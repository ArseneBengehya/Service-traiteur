import { prisma } from "@/lib/prisma";
import { requireAdmin, requireAuth } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { handleApiError, HttpError, ok, parseJsonBody, parsePositiveIntId } from "@/lib/http";
import { commandeUpdateSchema } from "@/lib/validators/operations";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireAuth();
    const { id: rawId } = await context.params;
    const id = parsePositiveIntId(rawId);

    const commande = await prisma.commande.findUnique({
      where: { id },
      include: {
        client: {
          select: {
            id: true,
            nom: true,
            prenom: true,
            email: true,
            telephone: true,
            entreprise: true,
          },
        },
        devis: {
          include: {
            lignes: {
              include: {
                plat: { select: { id: true, nom: true, uniteMesure: true } },
              },
            },
            options: {
              include: {
                option: {
                  select: { id: true, nom: true, categorieService: true, typeTarification: true },
                },
              },
            },
          },
        },
        paiements: { orderBy: { datePaiement: "desc" } },
      },
    });

    if (!commande) throw new HttpError(404, "Commande introuvable.");
    if (session.role === "CLIENT" && commande.clientId !== session.id) {
      throw new HttpError(403, "Accès refusé à cette commande.");
    }

    return ok({
      commande: {
        ...commande,
        montantTotal: Number(commande.montantTotal),
        montantPaye: Number(commande.montantPaye),
        paiements:
          session.role === "MEMBRE"
            ? []
            : commande.paiements.map((p) => ({ ...p, montant: Number(p.montant) })),
        devis: {
          ...commande.devis,
          remise: Number(commande.devis.remise),
          totalHT: Number(commande.devis.totalHT),
          totalTTC: Number(commande.devis.totalTTC),
          notesInternes: session.role === "CLIENT" ? "" : commande.devis.notesInternes,
          lignes: commande.devis.lignes.map((l) => ({
            ...l,
            prixUnitaireApplique: Number(l.prixUnitaireApplique),
            sousTotal: Number(l.sousTotal),
          })),
          options: commande.devis.options.map((o) => ({
            ...o,
            prixApplique: Number(o.prixApplique),
            sousTotal: Number(o.sousTotal),
          })),
        },
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireAdmin();
    const { id: rawId } = await context.params;
    const id = parsePositiveIntId(rawId);
    const body = await parseJsonBody(request);
    const data = commandeUpdateSchema.parse(body);

    const updated = await prisma.commande.update({
      where: { id },
      data: {
        ...(data.statutProduction ? { statutProduction: data.statutProduction } : {}),
      },
    });

    await logAudit({
      actor: session,
      action: "COMMANDE_STATUS_UPDATE",
      entity: "Commande",
      entityId: updated.reference,
      details: `Statut de production de ${updated.reference} passé à ${updated.statutProduction}.`,
    });

    return ok({
      commande: {
        ...updated,
        montantTotal: Number(updated.montantTotal),
        montantPaye: Number(updated.montantPaye),
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
