import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { handleApiError, ok } from "@/lib/http";

export async function GET(request: Request) {
  try {
    const session = await requireAuth();
    const url = new URL(request.url);
    const statutParam = url.searchParams.get("statut");

    const where: Record<string, unknown> = {};
    if (session.role === "CLIENT") {
      where.clientId = session.id;
    } else if (session.role === "MEMBRE") {
      where.statutProduction = { not: "ANNULE" };
    }
    if (
      statutParam &&
      ["A_PREPARER", "EN_COURS", "PRET", "LIVRE", "TERMINE", "ANNULE"].includes(
        statutParam,
      )
    ) {
      where.statutProduction = statutParam;
    }

    const commandes = await prisma.commande.findMany({
      where,
      include: {
        client: {
          select: {
            id: true,
            nom: true,
            prenom: true,
            telephone: true,
            entreprise: true,
            ...(session.role === "MEMBRE" ? {} : { email: true }),
          },
        },
        devis: {
          select: {
            id: true,
            reference: true,
            typeEvenement: true,
            dateEvenement: true,
            heureLivraison: true,
            lieuEvenement: true,
            nombreInvites: true,
            modeCreation: true,
            prixParPlat: true,
            elementsDemandes: true,
            fruitsDemandes: true,
            notesClient: true,
            ...(session.role === "CLIENT" ? {} : { notesInternes: true }),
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
        ...(session.role === "MEMBRE"
          ? {}
          : {
              paiements: {
                orderBy: { datePaiement: "desc" as const },
              },
            }),
      },
      orderBy: [{ devis: { dateEvenement: "asc" } }, { dateValidation: "desc" }],
    });

    return ok({
      commandes: commandes.map((c) => {
        const paiementsList =
          "paiements" in c && Array.isArray(c.paiements) ? c.paiements : undefined;
        return {
          ...c,
          montantTotal: Number(c.montantTotal),
          montantPaye: Number(c.montantPaye),
          ...(paiementsList
            ? {
                paiements: paiementsList.map((p) => ({
                  ...p,
                  montant: Number(p.montant),
                })),
              }
            : {}),
          devis: {
            ...c.devis,
            prixParPlat:
              c.devis.prixParPlat !== null ? Number(c.devis.prixParPlat) : null,
            lignes: c.devis.lignes.map((l) => ({
              ...l,
              prixUnitaireApplique: Number(l.prixUnitaireApplique),
              sousTotal: Number(l.sousTotal),
            })),
            options: c.devis.options.map((o) => ({
              ...o,
              prixApplique: Number(o.prixApplique),
              sousTotal: Number(o.sousTotal),
            })),
          },
        };
      }),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
