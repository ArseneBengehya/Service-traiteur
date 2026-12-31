import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { handleApiError, HttpError, ok, parsePositiveIntId } from "@/lib/http";
import { generateNextReference } from "@/lib/pricing";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireAuth();
    const { id: rawId } = await context.params;
    const id = parsePositiveIntId(rawId);

    const devis = await prisma.devis.findUnique({
      where: { id },
      include: { commande: true },
    });
    if (!devis) throw new HttpError(404, "Devis introuvable.");

    if (session.role === "MEMBRE") {
      throw new HttpError(403, "Action non autorisée pour ce rôle.");
    }
    if (session.role === "CLIENT") {
      if (devis.clientId !== session.id) {
        throw new HttpError(403, "Accès refusé à ce devis.");
      }
      if (devis.statut !== "ENVOYE" && devis.statut !== "ACCEPTE") {
        throw new HttpError(
          400,
          "Seul un devis envoyé par l'équipe peut être validé en commande.",
        );
      }
    } else if (devis.statut === "REFUSE" || devis.statut === "EXPIRE") {
      throw new HttpError(400, "Un devis refusé ou expiré ne peut pas être converti.");
    }

    if (devis.commande) {
      return ok({
        commande: {
          ...devis.commande,
          montantTotal: Number(devis.commande.montantTotal),
          montantPaye: Number(devis.commande.montantPaye),
        },
        alreadyExists: true,
      });
    }

    const commande = await prisma.$transaction(async (tx) => {
      await tx.devis.update({
        where: { id },
        data: { statut: "ACCEPTE" },
      });
      const reference = await generateNextReference(tx, "CMD");
      return tx.commande.create({
        data: {
          reference,
          devisId: devis.id,
          clientId: devis.clientId,
          statutProduction: "A_PREPARER",
          montantTotal: devis.totalTTC,
          montantPaye: 0,
          statutPaiement: "EN_ATTENTE",
          dateValidation: new Date(),
        },
      });
    });

    await logAudit({
      actor: session,
      action: "DEVIS_CONVERT",
      entity: "Commande",
      entityId: commande.reference,
      details: `Conversion du devis ${devis.reference} en commande ${commande.reference} (${Number(commande.montantTotal)}).`,
    });

    return ok(
      {
        commande: {
          ...commande,
          montantTotal: Number(commande.montantTotal),
          montantPaye: Number(commande.montantPaye),
        },
      },
      201,
    );
  } catch (error) {
    return handleApiError(error);
  }
}
