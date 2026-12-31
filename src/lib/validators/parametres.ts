import { z } from "zod";

const imageUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine(
    (val) =>
      val === "" ||
      val.startsWith("/") ||
      val.startsWith("https://") ||
      val.startsWith("http://"),
    "URL d'image invalide (utilisez un chemin local /... ou http(s)://).",
  );

export const parametreGeneralSchema = z.object({
  nomGroupe: z.string().trim().min(2).max(120),
  slogan: z.string().trim().min(2).max(200),
  telephoneContact: z.string().trim().min(6).max(30),
  numeroWhatsapp: z.string().trim().min(6).max(30),
  emailContact: z.string().trim().email("Email de contact invalide."),
  adresseBase: z.string().trim().min(2).max(200),
  devisePrincipale: z.string().trim().min(1).max(10),
  tauxAcompteDefaut: z.coerce.number().int().min(0).max(100),
  tauxTaxe: z.coerce.number().min(0).max(100),
  conditionsGenerales: z.string().trim().min(5).max(10000),
});

export const categoryCreateSchema = z.object({
  nom: z.string().trim().min(2).max(80),
  description: z.string().trim().max(400).default(""),
  ordreAffichage: z.coerce.number().int().min(0).max(999).default(1),
  estActive: z.boolean().default(true),
});

export const categoryUpdateSchema = categoryCreateSchema.partial();

export const allergeneCreateSchema = z.object({
  nom: z.string().trim().min(2).max(60),
});

export const platCreateSchema = z.object({
  categoryId: z.coerce.number().int().positive(),
  nom: z.string().trim().min(2).max(120),
  description: z.string().trim().min(2).max(800),
  prixUnitaire: z.coerce.number().positive("Le prix doit être supérieur à 0."),
  uniteMesure: z.string().trim().min(1).max(60),
  minCommande: z.coerce.number().int().min(1).max(10000).default(1),
  imageUrl: imageUrlSchema.default("/images/plat-default.jpg"),
  estDisponible: z.boolean().default(true),
  allergeneIds: z.array(z.coerce.number().int().positive()).default([]),
});

export const platUpdateSchema = platCreateSchema.partial();

export const optionServiceCreateSchema = z.object({
  nom: z.string().trim().min(2).max(120),
  categorieService: z.enum(["PERSONNEL", "MATERIEL", "LIVRAISON", "AUTRE"]),
  typeTarification: z.enum(["FORFAIT", "PAR_INVITE", "PAR_UNITE"]),
  prix: z.coerce.number().min(0, "Le prix ne peut pas être négatif."),
  description: z.string().trim().min(2).max(500),
  estActif: z.boolean().default(true),
});

export const optionServiceUpdateSchema = optionServiceCreateSchema.partial();

export const dateBloqueeCreateSchema = z.object({
  date: z.string().min(8, "Date invalide.").refine((val) => !Number.isNaN(Date.parse(val)), {
    message: "Date invalide.",
  }),
  motif: z.string().trim().min(2, "Le motif est requis.").max(200),
});

export const formulePlatCreateSchema = z.object({
  nom: z.string().trim().min(2, "Nom requis.").max(120),
  prixParPlat: z.coerce.number().positive("Le prix par plat doit être supérieur à 0."),
  maxNourritures: z.coerce
    .number()
    .int()
    .min(1, "Minimum 1 nourriture.")
    .max(50, "Maximum 50 nourritures."),
  description: z.string().trim().max(500).default(""),
  elementsSuggere: z.string().trim().max(500).default(""),
  estActive: z.boolean().default(true),
});

export const formulePlatUpdateSchema = formulePlatCreateSchema.partial();

export const regleNourritureCreateSchema = z.object({
  nom: z.string().trim().min(2, "Nom requis.").max(100),
  prixMinPlat: z.coerce.number().positive("Le prix minimum doit être supérieur à 0."),
  motif: z.string().trim().max(400).default(""),
  estActive: z.boolean().default(true),
});

export const regleNourritureUpdateSchema = regleNourritureCreateSchema.partial();
