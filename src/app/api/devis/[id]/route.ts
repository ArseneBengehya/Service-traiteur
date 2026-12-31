import { prisma } from "@/lib/prisma";
import { requireAdmin, requireAuth } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { handleApiError, HttpError, ok, parseJsonBody, parsePositiveIntId } from "@/lib/http";
import { getPublicParametres } from "@/lib/parametres";
import { computeDevisTotals } from "@/lib/pricing";
import { devisAdminUpdateSchema } from "@/lib/validators/operations";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireAuth();
    const { id: rawId } = await context.params;
    const id = parsePositiveIntId(rawId);

    const devis = await prisma.devis.findUnique({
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
        lignes: {
          include: {
            plat: {
              select: { id: true, nom: true, uniteMesure: true, prixUnitaire: true },
            },
          },
        },
        options: {
          include: {
            option: {
              select: { id: true, nom: true, typeTarification: true, prix: true },
            },
          },
        },
        commande: {
          select: {
            id: true,
            reference: true,
            statutProduction: true,
            statutPaiement: true,
            montantTotal: true,
            montantPaye: true,
          },
        },
      },
    });

    if (!devis) throw new HttpError(404, "Devis introuvable.");

    if (session.role === "CLIENT" && devis.clientId !== session.id) {
      throw new HttpError(403, "Accès refusé à ce devis.");
    }
    if (session.role === "MEMBRE") {
      throw new HttpError(403, "Accès refusé aux devis.");
    }

    return ok({
      devis: {
        ...devis,
        remise: Number(devis.remise),
        totalHT: Number(devis.totalHT),
        totalTTC: Number(devis.totalTTC),
        notesInternes: session.role === "CLIENT" ? "" : devis.notesInternes,
        lignes: devis.lignes.map((l) => ({
          ...l,
          prixUnitaireApplique: Number(l.prixUnitaireApplique),
          sousTotal: Number(l.sousTotal),
          plat: { ...l.plat, prixUnitaire: Number(l.plat.prixUnitaire) },
        })),
        options: devis.options.map((o) => ({
          ...o,
          prixApplique: Number(o.prixApplique),
          sousTotal: Number(o.sousTotal),
          option: { ...o.option, prix: Number(o.option.prix) },
        })),
        commande: devis.commande
          ? {
              ...devis.commande,
              montantTotal: Number(devis.commande.montantTotal),
              montantPaye: Number(devis.commande.montantPaye),
            }
          : null,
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
    const data = devisAdminUpdateSchema.parse(body);

    const existing = await prisma.devis.findUnique({
      where: { id },
      include: {
        lignes: { include: { plat: true } },
        options: { include: { option: true } },
      },
    });
    if (!existing) throw new HttpError(404, "Devis introuvable.");

    const parametres = await getPublicParametres();
    const nombreInvites = data.nombreInvites ?? existing.nombreInvites;
    const remise = data.remise ?? Number(existing.remise);

    let recalculated: ReturnType<typeof computeDevisTotals> | null = null;
    if (
      data.lignes !== undefined ||
      data.options !== undefined ||
      data.remise !== undefined ||
      data.nombreInvites !== undefined
    ) {
      const lignesSource = data.lignes
        ? await (async () => {
            const ids = Array.from(new Set(data.lignes!.map((l) => l.platId)));
            const plats = await prisma.plat.findMany({ where: { id: { in: ids } } });
            const map = new Map(plats.map((p) => [p.id, p]));
            return data.lignes!.map((l) => {
              const p = map.get(l.platId);
              if (!p) throw new HttpError(404, `Plat #${l.platId} introuvable.`);
              return {
                platId: p.id,
                nom: p.nom,
                prixUnitaire: Number(p.prixUnitaire),
                minCommande: p.minCommande,
                estDisponible: p.estDisponible,
                quantite: l.quantite,
              };
            });
          })()
        : existing.lignes.map((l) => ({
            platId: l.platId,
            nom: l.plat.nom,
            prixUnitaire: Number(l.prixUnitaireApplique),
            minCommande: 1,
            estDisponible: true,
            quantite: l.quantite,
          }));

      const optionsSource = data.options
        ? await (async () => {
            const ids = Array.from(new Set(data.options!.map((o) => o.optionId)));
            const opts =
              ids.length > 0
                ? await prisma.optionService.findMany({ where: { id: { in: ids } } })
                : [];
            const map = new Map(opts.map((o) => [o.id, o]));
            return data.options!.map((o) => {
              const opt = map.get(o.optionId);
              if (!opt) throw new HttpError(404, `Service #${o.optionId} introuvable.`);
              return {
                optionId: opt.id,
                nom: opt.nom,
                typeTarification: opt.typeTarification,
                prix: Number(opt.prix),
                estActif: opt.estActif,
                quantiteDemandee: o.quantite,
              };
            });
          })()
        : existing.options.map((o) => ({
            optionId: o.optionId,
            nom: o.option.nom,
            typeTarification: o.option.typeTarification,
            prix: Number(o.prixApplique),
            estActif: true,
            quantiteDemandee: o.quantite,
          }));

      recalculated = computeDevisTotals({
        lignes: lignesSource,
        options: optionsSource,
        nombreInvites,
        remise,
        tauxTaxe: parametres.tauxTaxe,
        tauxAcompteDefaut: parametres.tauxAcompteDefaut,
      });
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (recalculated) {
        await tx.ligneDevis.deleteMany({ where: { devisId: id } });
        await tx.devisOption.deleteMany({ where: { devisId: id } });
      }
      return tx.devis.update({
        where: { id },
        data: {
          statut: data.statut,
          notesInternes: data.notesInternes,
          notesClient: data.notesClient,
          nombreInvites: data.nombreInvites,
          dateEvenement: data.dateEvenement ? new Date(data.dateEvenement) : undefined,
          heureLivraison: data.heureLivraison,
          lieuEvenement: data.lieuEvenement,
          ...(recalculated
            ? {
                remise: recalculated.remise,
                totalHT: recalculated.totalHT,
                totalTTC: recalculated.totalTTC,
                lignes: { create: recalculated.lignes },
                options: { create: recalculated.options },
              }
            : {}),
        },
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
          lignes: {
            include: {
              plat: { select: { id: true, nom: true, uniteMesure: true, prixUnitaire: true } },
            },
          },
          options: {
            include: {
              option: { select: { id: true, nom: true, typeTarification: true, prix: true } },
            },
          },
          commande: true,
        },
      });
    });

    await logAudit({
      actor: session,
      action: "DEVIS_UPDATE",
      entity: "Devis",
      entityId: updated.reference,
      details: `Mise à jour du devis ${updated.reference} (statut: ${updated.statut}, remise: ${Number(updated.remise)}, TTC: ${Number(updated.totalTTC)}).`,
    });

    return ok({
      devis: {
        ...updated,
        remise: Number(updated.remise),
        totalHT: Number(updated.totalHT),
        totalTTC: Number(updated.totalTTC),
        lignes: updated.lignes.map((l) => ({
          ...l,
          prixUnitaireApplique: Number(l.prixUnitaireApplique),
          sousTotal: Number(l.sousTotal),
          plat: { ...l.plat, prixUnitaire: Number(l.plat.prixUnitaire) },
        })),
        options: updated.options.map((o) => ({
          ...o,
          prixApplique: Number(o.prixApplique),
          sousTotal: Number(o.sousTotal),
          option: { ...o.option, prix: Number(o.option.prix) },
        })),
        commande: updated.commande
          ? {
              ...updated.commande,
              montantTotal: Number(updated.commande.montantTotal),
              montantPaye: Number(updated.commande.montantPaye),
            }
          : null,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin();
    const { id: rawId } = await context.params;
    const id = parsePositiveIntId(rawId);

    const existing = await prisma.devis.findUnique({
      where: { id },
      include: { commande: { select: { id: true } } },
    });
    if (!existing) throw new HttpError(404, "Devis introuvable.");
    if (existing.commande) {
      throw new HttpError(
        409,
        "Impossible de supprimer un devis déjà converti en commande.",
      );
    }

    await prisma.devis.delete({ where: { id } });
    return ok({ deleted: true, id });
  } catch (error) {
    return handleApiError(error);
  }
}
