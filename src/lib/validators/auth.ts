import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("Adresse email invalide.").toLowerCase(),
  password: z.string().min(1, "Le mot de passe est requis."),
});

export const registerSchema = z.object({
  nom: z.string().trim().min(2, "Le nom doit contenir au moins 2 caractères.").max(80),
  prenom: z.string().trim().min(2, "Le prénom doit contenir au moins 2 caractères.").max(80),
  email: z.string().trim().email("Adresse email invalide.").toLowerCase(),
  telephone: z
    .string()
    .trim()
    .min(6, "Numéro de téléphone invalide.")
    .max(30),
  entreprise: z.string().trim().max(120).optional().or(z.literal("")),
  password: z
    .string()
    .min(8, "Le mot de passe doit contenir au moins 8 caractères.")
    .max(128),
});

export const updateProfileSchema = z.object({
  nom: z.string().trim().min(2, "Le nom est trop court.").max(80).optional(),
  prenom: z.string().trim().min(2, "Le prénom est trop court.").max(80).optional(),
  telephone: z.string().trim().min(6, "Téléphone invalide.").max(30).optional(),
  entreprise: z.string().trim().max(120).nullable().optional(),
  avatarUrl: z
    .string()
    .trim()
    .max(500)
    .refine(
      (val) =>
        val === "" ||
        val.startsWith("/") ||
        val.startsWith("https://") ||
        val.startsWith("http://"),
      "URL d'avatar invalide.",
    )
    .nullable()
    .optional(),
  currentPassword: z.string().optional(),
  newPassword: z
    .string()
    .min(8, "Le nouveau mot de passe doit contenir au moins 8 caractères.")
    .max(128)
    .optional(),
});
