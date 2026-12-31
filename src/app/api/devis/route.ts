import { prisma } from "@/lib/prisma";
import {
  getSession,
  hashPassword,
  requireAuth,
  setSessionCookie,
} from "@/lib/auth";
import { handleApiError, HttpError, ok, parseJsonBody } from "@/lib/http";
import { normalizeDateUtcMidnight } from "@/lib/format";
import { getPublicParametres } from "@/lib/parametres";
import { computeDevisTotals, generateNextReference, roundMoney } from "@/lib/pricing";
import { buildResumeAdmin, evaluateFormuleRules } from "@/lib/ai";
import { devisCreateSchema } from "@/lib/validators/operations";

function serializeDevis<
  T extends {
    remise: unknown;
    totalHT: unknown;
    totalTTC: unknown;
    prixParPlat?: unknown;
    lignes?: Array<{ prixUnitaireApplique: unknown; sousTotal: unknown; plat?: { prixUnitaire: unknown } }>;
    options?: Array<{ prixApplique: unknown; sousTotal: unknown; option?: { prix: unknown } }>;
    commande?: { montantTotal: unknown; montantPaye: unknown } | null;
    formulePlat?: { prixParPlat: unknown } | null;
  },
>(d: T) {
  return {
    ...d,
    remise: Number(d.remise),
    totalHT: Number(d.totalHT),
    totalTTC: Number(d.totalTTC),
    ...(d.prixParPlat !== undefined
      ? { prixParPlat: d.prixParPlat !== null ? Number(d.prixParPlat) : null }
      : {}),
    ...(d.formulePlat !== undefined
      ? {
          formulePlat: d.formulePlat
            ? { ...d.formulePlat, prixParPlat: Number(d.formulePlat.prixParPlat) }
            : null,
        }
      : {}),
    ...(d.lignes
      ? {
          lignes: d.lignes.map((l) => ({
            ...l,
            prixUnitaireApplique: Number(l.prixUnitaireApplique),
            sousTotal: Number(l.sousTotal),
            ...(l.plat ? { plat: { ...l.plat, prixUnitaire: Number(l.plat.prixUnitaire) } } : {}),
          })),
        }
      : {}),
    ...(d.options
      ? {
          options: d.options.map((o) => ({
            ...o,
            prixApplique: Number(o.prixApplique),
            sousTotal: Number(o.sousTotal),
            ...(o.option ? { option: { ...o.option, prix: Number(o.option.prix) } } : {}),
          })),
        }
      : {}),
    ...(d.commande !== undefined
      ? {
          commande: d.commande
            ? {
                ...d.commande,
                montantTotal: Number(d.commande.montantTotal),
                montantPaye: Number(d.commande.montantPaye),
              }
            : null,
        }
      : {}),
  };
}

export async function GET(request: Request) {
  try {
    const session = await requireAuth();
    if (session.role === "MEMBRE") {
      throw new HttpError(
        403,
        "Les membres consultent les commandes validées dans le planning.",
      );
    }

    const url = new URL(request.url);
    const statutParam = url.searchParams.get("statut");
    const where: Record<string, unknown> = {};

    if (session.role === "CLIENT") {
      where.clientId = session.id;
    }
    if (
      statutParam &&
      ["BROUILLON", "EN_ATTENTE", "ENVOYE", "ACCEPTE", "REFUSE", "EXPIRE"].includes(
        statutParam,
      )
    ) {
      where.statut = statutParam;
    }

    const devisList = await prisma.devis.findMany({
      where,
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
        formulePlat: {
          select: { id: true, nom: true, prixParPlat: true, maxNourritures: true },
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
      orderBy: { createdAt: "desc" },
    });

    return ok({
      devis: devisList.map((d) => serializeDevis(d)),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const body = await parseJsonBody(request);
    const data = devisCreateSchema.parse(body);

    const session = await getSession();
    const parametres = await getPublicParametres();

    // Vérifier que la date n'est pas bloquée
    const eventDay = normalizeDateUtcMidnight(data.dateEvenement);
    const blocked = await prisma.dateBloquee.findUnique({
      where: { date: eventDay },
    });
    if (blocked) {
      throw new HttpError(
        409,
        `Cette date n'est pas disponible (${blocked.motif}). Veuillez choisir une autre date.`,
      );
    }

    // Déterminer ou créer le client
    let clientId: number;
    let newlyCreatedClient: {
      id: number;
      email: string;
      role: "CLIENT";
      nom: string;
      prenom: string;
    } | null = null;

    if (session) {
      if (session.role !== "CLIENT" && session.role !== "ADMIN" && session.role !== "SUPER_ADMIN") {
        throw new HttpError(
          403,
          "Un membre d'équipe ne peut pas soumettre un devis depuis ce compte.",
        );
      }
      clientId = session.id;
    } else {
      if (!data.clientInfo) {
        throw new HttpError(
          400,
          "Veuillez vous connecter ou renseigner vos coordonnées pour enregistrer votre devis.",
        );
      }
      const existing = await prisma.user.findUnique({
        where: { email: data.clientInfo.email },
        select: { id: true, role: true },
      });
      if (existing) {
        throw new HttpError(
          409,
          "Un compte existe déjà avec cet email. Veuillez vous connecter pour soumettre ce devis.",
        );
      }
      const randomPassword =
        data.clientInfo.password ??
        `Client!${Math.random().toString(36).slice(2, 12)}`;
      const passwordHash = await hashPassword(randomPassword);
      const created = await prisma.user.create({
        data: {
          nom: data.clientInfo.nom,
          prenom: data.clientInfo.prenom,
          email: data.clientInfo.email,
          telephone: data.clientInfo.telephone,
          entreprise: data.clientInfo.entreprise || null,
          passwordHash,
          role: "CLIENT",
          estActif: true,
        },
        select: { id: true, email: true, role: true, nom: true, prenom: true },
      });
      clientId = created.id;
      newlyCreatedClient = {
        id: created.id,
        email: created.email,
        role: "CLIENT",
        nom: created.nom,
        prenom: created.prenom,
      };
    }

    // Charger les plats et options depuis la DB (tarifs faisant autorité côté serveur)
    const isAiMode = data.modeCreation === "SUR_MESURE_IA";
    const platIds = isAiMode ? [] : Array.from(new Set(data.lignes.map((l) => l.platId)));
    const optionIds = Array.from(new Set(data.options.map((o) => o.optionId)));

    const [plats, options, formulesRows, clientUser] = await Promise.all([
      platIds.length > 0
        ? prisma.plat.findMany({ where: { id: { in: platIds } } })
        : Promise.resolve([]),
      optionIds.length > 0
        ? prisma.optionService.findMany({ where: { id: { in: optionIds } } })
        : Promise.resolve([]),
      isAiMode
        ? prisma.formulePlat.findMany({ where: { estActive: true }, orderBy: { prixParPlat: "asc" } })
        : Promise.resolve([]),
      prisma.user.findUnique({
        where: { id: clientId },
        select: { nom: true, prenom: true },
      }),
    ]);

    const platMap = new Map(plats.map((p) => [p.id, p]));
    const optionMap = new Map(options.map((o) => [o.id, o]));

    const lignesInput = isAiMode
      ? []
      : data.lignes.map((item) => {
          const plat = platMap.get(item.platId);
          if (!plat) throw new HttpError(404, `Plat #${item.platId} introuvable.`);
          return {
            platId: plat.id,
            nom: plat.nom,
            prixUnitaire: Number(plat.prixUnitaire),
            minCommande: plat.minCommande,
            estDisponible: plat.estDisponible,
            quantite: item.quantite,
          };
        });

    const optionsInput = data.options.map((item) => {
      const opt = optionMap.get(item.optionId);
      if (!opt) throw new HttpError(404, `Service #${item.optionId} introuvable.`);
      return {
        optionId: opt.id,
        nom: opt.nom,
        typeTarification: opt.typeTarification,
        prix: Number(opt.prix),
        estActif: opt.estActif,
        quantiteDemandee: item.quantite,
      };
    });

    const baseTotals = computeDevisTotals({
      lignes: lignesInput,
      options: optionsInput,
      nombreInvites: data.nombreInvites,
      remise: 0,
      tauxTaxe: parametres.tauxTaxe,
      tauxAcompteDefaut: parametres.tauxAcompteDefaut,
    });

    let totalHT = baseTotals.totalHT;
    let totalTTC = baseTotals.totalTTC;
    let resolvedFormuleId: number | null = null;
    let resolvedPrixParPlat: number | null = null;
    let serverResumeIA: string | null = null;
    let serverAlertesIA: string[] = [];

    if (isAiMode) {
      const formulesInfo = formulesRows.map((f) => ({
        id: f.id,
        nom: f.nom,
        prixParPlat: Number(f.prixParPlat),
        maxNourritures: f.maxNourritures,
        description: f.description,
        elementsSuggere: f.elementsSuggere,
      }));

      const formuleChoisie = data.formulePlatId
        ? formulesInfo.find((f) => f.id === data.formulePlatId) ?? null
        : null;

      if (data.formulePlatId && !formuleChoisie) {
        throw new HttpError(404, "La formule de plat sélectionnée est introuvable.");
      }

      resolvedFormuleId = formuleChoisie?.id ?? null;
      resolvedPrixParPlat = formuleChoisie?.prixParPlat ?? data.prixParPlat ?? null;

      if (!resolvedPrixParPlat || resolvedPrixParPlat <= 0) {
        throw new HttpError(400, "Veuillez indiquer une formule ou un prix par plat valide.");
      }

      const evaluation = evaluateFormuleRules({
        elementsDemandes: data.elementsDemandes,
        formuleChoisie,
        prixParPlat: resolvedPrixParPlat,
        formules: formulesInfo,
        devise: parametres.devisePrincipale,
      });

      // Blocage strict côté serveur : ne jamais dépasser maxNourritures
      if (formuleChoisie && data.elementsDemandes.length > formuleChoisie.maxNourritures) {
        throw new HttpError(
          400,
          evaluation.alertes[0]?.message ??
            `Cette formule autorise au maximum ${formuleChoisie.maxNourritures} nourritures différentes.`,
        );
      }

      serverAlertesIA = evaluation.alertes.map((a) => a.message);

      const clientFullName = clientUser
        ? `${clientUser.prenom} ${clientUser.nom}`
        : data.clientInfo
          ? `${data.clientInfo.prenom} ${data.clientInfo.nom}`
          : "Le client";

      serverResumeIA = buildResumeAdmin({
        clientName: clientFullName,
        nombreInvites: data.nombreInvites,
        formule: formuleChoisie,
        prixParPlat: resolvedPrixParPlat,
        elementsDemandes: data.elementsDemandes,
        fruitsDemandes: data.fruitsDemandes,
        typeEvenement: data.typeEvenement,
        lieu: data.adresseNormalisee || data.lieuEvenement,
        devise: parametres.devisePrincipale,
      });

      const subFormule = roundMoney(resolvedPrixParPlat * data.nombreInvites);
      totalHT = roundMoney(subFormule + baseTotals.sousTotalOptions);
      const taxAmount = roundMoney((totalHT * parametres.tauxTaxe) / 100);
      totalTTC = roundMoney(totalHT + taxAmount);
    }

    const createdDevis = await prisma.$transaction(async (tx) => {
      const reference = await generateNextReference(tx, "DEV");
      return tx.devis.create({
        data: {
          reference,
          clientId,
          modeCreation: data.modeCreation,
          typeEvenement: data.typeEvenement,
          dateEvenement: new Date(data.dateEvenement),
          heureLivraison: data.heureLivraison,
          lieuEvenement: data.lieuEvenement,
          adresseNormalisee: data.adresseNormalisee || null,
          latitude: data.latitude ?? null,
          longitude: data.longitude ?? null,
          nombreInvites: data.nombreInvites,
          formulePlatId: resolvedFormuleId,
          prixParPlat: resolvedPrixParPlat,
          demandeTexteLibre: isAiMode ? data.demandeTexteLibre || null : null,
          elementsDemandes: isAiMode ? data.elementsDemandes : [],
          fruitsDemandes: isAiMode ? data.fruitsDemandes : [],
          resumeIA: isAiMode ? serverResumeIA : null,
          alertesIA: isAiMode ? serverAlertesIA : [],
          statut: "EN_ATTENTE",
          remise: baseTotals.remise,
          totalHT,
          totalTTC,
          notesClient: data.notesClient,
          notesInternes: "",
          lignes: baseTotals.lignes.length > 0 ? { create: baseTotals.lignes } : undefined,
          options: baseTotals.options.length > 0 ? { create: baseTotals.options } : undefined,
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
          formulePlat: {
            select: { id: true, nom: true, prixParPlat: true, maxNourritures: true },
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
          commande: true,
        },
      });
    });

    if (newlyCreatedClient) {
      await setSessionCookie(newlyCreatedClient);
    }

    return ok({ devis: serializeDevis(createdDevis) }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
