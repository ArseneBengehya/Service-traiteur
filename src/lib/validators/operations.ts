import { z } from "zod";

export const devisLigneInputSchema = z.object({
  platId: z.coerce.number().int().positive(),
  quantite: z.coerce.number().int().positive(),
});

export const devisOptionInputSchema = z.object({
  optionId: z.coerce.number().int().positive(),
  quantite: z.coerce.number().int().positive().default(1),
});

export const devisCreateSchema = z
  .object({
    modeCreation: z.enum(["CATALOGUE", "SUR_MESURE_IA"]).default("CATALOGUE"),
    typeEvenement: z.string().trim().min(2).max(80),
    dateEvenement: z.string().refine((val) => !Number.isNaN(Date.parse(val)), {
      message: "Date d'événement invalide.",
    }),
    heureLivraison: z.string().trim().min(3).max(20),
    lieuEvenement: z.string().trim().min(3).max(240),
    adresseNormalisee: z.string().trim().max(400).optional().nullable(),
    latitude: z.coerce.number().min(-90).max(90).optional().nullable(),
    longitude: z.coerce.number().min(-180).max(180).optional().nullable(),
    nombreInvites: z.coerce.number().int().min(1).max(10000),
    notesClient: z.string().trim().max(2000).default(""),
    lignes: z.array(devisLigneInputSchema).default([]),
    options: z.array(devisOptionInputSchema).default([]),
    // Champs mode SUR_MESURE_IA
    formulePlatId: z.coerce.number().int().positive().optional().nullable(),
    prixParPlat: z.coerce.number().positive().optional().nullable(),
    demandeTexteLibre: z.string().trim().max(3000).optional().nullable(),
    elementsDemandes: z.array(z.string().trim().min(1).max(80)).default([]),
    fruitsDemandes: z.array(z.string().trim().min(1).max(80)).default([]),
    resumeIA: z.string().trim().max(4000).optional().nullable(),
    alertesIA: z.array(z.string().trim().max(500)).default([]),
    // Coordonnées client si non connecté (création rapide ou rattachement)
    clientInfo: z
      .object({
        nom: z.string().trim().min(2).max(80),
        prenom: z.string().trim().min(2).max(80),
        email: z.string().trim().email().toLowerCase(),
        telephone: z.string().trim().min(6).max(30),
        entreprise: z.string().trim().max(120).optional().or(z.literal("")),
        password: z.string().min(8).max(128).optional(),
      })
      .optional(),
  })
  .superRefine((val, ctx) => {
    if (val.modeCreation === "CATALOGUE" && val.lignes.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["lignes"],
        message: "Veuillez sélectionner au moins un plat.",
      });
    }
    if (val.modeCreation === "SUR_MESURE_IA") {
      if (!val.formulePlatId && !val.prixParPlat) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["formulePlatId"],
          message: "Veuillez choisir une formule ou un budget par plat.",
        });
      }
      if (
        val.elementsDemandes.length === 0 &&
        val.fruitsDemandes.length === 0 &&
        !val.demandeTexteLibre
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["demandeTexteLibre"],
          message: "Veuillez décrire les nourritures ou fruits souhaités.",
        });
      }
    }
  });

export const devisAnalyseIaSchema = z.object({
  texte: z.string().trim().min(3, "Décrivez ce que vous souhaitez pour votre fête.").max(3000),
  formulePlatId: z.coerce.number().int().positive().optional().nullable(),
  prixParPlat: z.coerce.number().positive().optional().nullable(),
  nombreInvites: z.coerce.number().int().positive().max(10000).optional().nullable(),
  lieuEvenement: z.string().trim().max(240).optional().nullable(),
  clientName: z.string().trim().max(120).optional(),
});

export const devisAdminUpdateSchema = z.object({
  statut: z
    .enum(["BROUILLON", "EN_ATTENTE", "ENVOYE", "ACCEPTE", "REFUSE", "EXPIRE"])
    .optional(),
  remise: z.coerce.number().min(0).optional(),
  notesInternes: z.string().trim().max(3000).optional(),
  notesClient: z.string().trim().max(2000).optional(),
  nombreInvites: z.coerce.number().int().min(1).max(10000).optional(),
  dateEvenement: z
    .string()
    .refine((val) => !Number.isNaN(Date.parse(val)), "Date invalide.")
    .optional(),
  heureLivraison: z.string().trim().min(3).max(20).optional(),
  lieuEvenement: z.string().trim().min(3).max(240).optional(),
  lignes: z.array(devisLigneInputSchema).min(1).optional(),
  options: z.array(devisOptionInputSchema).optional(),
});

export const commandeUpdateSchema = z.object({
  statutProduction: z
    .enum(["A_PREPARER", "EN_COURS", "PRET", "LIVRE", "TERMINE", "ANNULE"])
    .optional(),
});

export const paiementCreateSchema = z.object({
  commandeId: z.coerce.number().int().positive(),
  montant: z.coerce.number().positive("Le montant doit être supérieur à 0."),
  methode: z.enum(["MOBILE_MONEY", "CARTE_BANCAIRE", "VIREMENT", "ESPECES"]),
  referenceTransaction: z.string().trim().min(2).max(120),
  typePaiement: z.enum(["ACOMPTE", "SOLDE", "TOTAL"]),
});

export const userCreateByAdminSchema = z.object({
  nom: z.string().trim().min(2).max(80),
  prenom: z.string().trim().min(2).max(80),
  email: z.string().trim().email().toLowerCase(),
  telephone: z.string().trim().min(6).max(30),
  password: z.string().min(8).max(128),
  role: z.enum(["SUPER_ADMIN", "ADMIN", "MEMBRE", "CLIENT"]).default("MEMBRE"),
  posteGroupe: z.string().trim().max(100).optional().or(z.literal("")),
  entreprise: z.string().trim().max(120).optional().or(z.literal("")),
  estActif: z.boolean().default(true),
});

export const userUpdateByAdminSchema = z.object({
  nom: z.string().trim().min(2).max(80).optional(),
  prenom: z.string().trim().min(2).max(80).optional(),
  telephone: z.string().trim().min(6).max(30).optional(),
  role: z.enum(["SUPER_ADMIN", "ADMIN", "MEMBRE", "CLIENT"]).optional(),
  posteGroupe: z.string().trim().max(100).nullable().optional(),
  entreprise: z.string().trim().max(120).nullable().optional(),
  estActif: z.boolean().optional(),
  newPassword: z.string().min(8).max(128).optional(),
});

export const messageChatCreateSchema = z.object({
  canal: z.enum(["GENERAL", "CUISINE_LOGISTIQUE", "ANNONCES"]),
  contenu: z.string().trim().min(1, "Le message ne peut pas être vide.").max(2000),
  referenceCommande: z.string().trim().max(40).optional().or(z.literal("")),
});

export const messageChatPatchSchema = z.object({
  estEpingle: z.boolean(),
});
