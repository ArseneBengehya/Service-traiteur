import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { handleApiError, HttpError, ok, parseJsonBody } from "@/lib/http";
import { getPublicParametres } from "@/lib/parametres";
import { computeStatutPaiement, roundMoney } from "@/lib/pricing";
import { paiementCreateSchema } from "@/lib/validators/operations";

export async function GET() {
  try {
    const session = await requireAuth();
    if (session.role === "MEMBRE") {
      throw new HttpError(403, "Les membres n'ont pas accès aux paiements.");
    }

    const paiements = await prisma.paiement.findMany({
      where:
        session.role === "CLIENT"
          ? { commande: { clientId: session.id } }
          : undefined,
      include: {
        commande: {
          select: {
            id: true,
            reference: true,
            montantTotal: true,
            montantPaye: true,
            statutPaiement: true,
            client: {
              select: { id: true, nom: true, prenom: true, email: true },
            },
          },
        },
      },
      orderBy: { datePaiement: "desc" },
    });

    return ok({
      paiements: paiements.map((p) => ({
        ...p,
        montant: Number(p.montant),
        commande: {
          ...p.commande,
          montantTotal: Number(p.commande.montantTotal),
          montantPaye: Number(p.commande.montantPaye),
        },
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const session = await requireAuth();
    if (session.role === "MEMBRE") {
      throw new HttpError(403, "Action non autorisée pour un membre.");
    }

    const body = await parseJsonBody(request);
    const data = paiementCreateSchema.parse(body);

    const parametres = await getPublicParametres();

    const result = await prisma.$transaction(async (tx) => {
      const commande = await tx.commande.findUnique({
        where: { id: data.commandeId },
      });
      if (!commande) throw new HttpError(404, "Commande introuvable.");

      if (session.role === "CLIENT" && commande.clientId !== session.id) {
        throw new HttpError(403, "Accès refusé à cette commande.");
      }
      if (commande.statutProduction === "ANNULE") {
        throw new HttpError(400, "Impossible d'enregistrer un paiement sur une commande annulée.");
      }

      const total = Number(commande.montantTotal);
      const dejaPaye = Number(commande.montantPaye);
      const restant = roundMoney(Math.max(0, total - dejaPaye));
      if (data.montant > restant + 0.01) {
        throw new HttpError(
          400,
          `Le montant dépasse le solde restant (${restant} ${parametres.devisePrincipale}).`,
        );
      }

      const paiement = await tx.paiement.create({
        data: {
          commandeId: commande.id,
          montant: roundMoney(data.montant),
          devise: parametres.devisePrincipale,
          methode: data.methode,
          referenceTransaction: data.referenceTransaction,
          typePaiement: data.typePaiement,
          datePaiement: new Date(),
        },
      });

      const nouveauPaye = roundMoney(dejaPaye + data.montant);
      const nouveauStatut = computeStatutPaiement(total, nouveauPaye);

      const commandeMaj = await tx.commande.update({
        where: { id: commande.id },
        data: {
          montantPaye: nouveauPaye,
          statutPaiement: nouveauStatut,
        },
      });

      return { paiement, commande: commandeMaj };
    });

    await logAudit({
      actor: session,
      action: "PAIEMENT_CREATE",
      entity: "Paiement",
      entityId: result.paiement.referenceTransaction,
      details: `Paiement ${result.paiement.typePaiement} de ${Number(result.paiement.montant)} ${result.paiement.devise} (${result.paiement.methode}) sur ${result.commande.reference}.`,
    });

    return ok(
      {
        paiement: { ...result.paiement, montant: Number(result.paiement.montant) },
        commande: {
          ...result.commande,
          montantTotal: Number(result.commande.montantTotal),
          montantPaye: Number(result.commande.montantPaye),
        },
      },
      201,
    );
  } catch (error) {
    return handleApiError(error);
  }
}
