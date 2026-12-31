import type {
  CanalChat,
  CategorieService,
  MethodePaiement,
  Role,
  StatutDevis,
  StatutPaiement,
  StatutProduction,
  TypePaiement,
  TypeTarification,
} from "@prisma/client";

export type {
  CanalChat,
  CategorieService,
  MethodePaiement,
  Role,
  StatutDevis,
  StatutPaiement,
  StatutProduction,
  TypePaiement,
  TypeTarification,
};

export interface SessionUser {
  id: number;
  email: string;
  nom: string;
  prenom: string;
  role: Role;
  posteGroupe: string | null;
  entreprise: string | null;
  avatarUrl: string | null;
  telephone: string;
}

export interface JwtPayloadData {
  sub: string;
  email: string;
  role: Role;
  nom: string;
  prenom: string;
}

export const ROLE_HOME_PATHS: Record<Role, string> = {
  SUPER_ADMIN: "/super-admin",
  ADMIN: "/admin",
  MEMBRE: "/membre",
  CLIENT: "/mon-compte",
};

export const ROLE_LABELS: Record<Role, string> = {
  SUPER_ADMIN: "Super Administrateur",
  ADMIN: "Administrateur",
  MEMBRE: "Membre",
  CLIENT: "Client",
};

export const TEAM_ROLES: readonly Role[] = ["SUPER_ADMIN", "ADMIN", "MEMBRE"];
export const ADMIN_ROLES: readonly Role[] = ["SUPER_ADMIN", "ADMIN"];

export const CATEGORIE_SERVICE_LABELS: Record<CategorieService, string> = {
  PERSONNEL: "Personnel",
  MATERIEL: "Matériel",
  LIVRAISON: "Livraison",
  AUTRE: "Autre",
};

export const TYPE_TARIFICATION_LABELS: Record<TypeTarification, string> = {
  FORFAIT: "Forfait",
  PAR_INVITE: "Par invité",
  PAR_UNITE: "Par unité",
};

export const STATUT_DEVIS_LABELS: Record<StatutDevis, string> = {
  BROUILLON: "Brouillon",
  EN_ATTENTE: "En attente",
  ENVOYE: "Envoyé",
  ACCEPTE: "Accepté",
  REFUSE: "Refusé",
  EXPIRE: "Expiré",
};

export const STATUT_PRODUCTION_LABELS: Record<StatutProduction, string> = {
  A_PREPARER: "À préparer",
  EN_COURS: "En cours",
  PRET: "Prêt",
  LIVRE: "Livré",
  TERMINE: "Terminé",
  ANNULE: "Annulé",
};

export const STATUT_PAIEMENT_LABELS: Record<StatutPaiement, string> = {
  EN_ATTENTE: "En attente",
  ACOMPTE_VERSE: "Acompte versé",
  SOLDE_PAYE: "Solde payé",
};

export const METHODE_PAIEMENT_LABELS: Record<MethodePaiement, string> = {
  MOBILE_MONEY: "Mobile Money",
  CARTE_BANCAIRE: "Carte bancaire",
  VIREMENT: "Virement bancaire",
  ESPECES: "Espèces",
};

export const TYPE_PAIEMENT_LABELS: Record<TypePaiement, string> = {
  ACOMPTE: "Acompte",
  SOLDE: "Solde",
  TOTAL: "Total",
};

export const CANAL_CHAT_LABELS: Record<CanalChat, string> = {
  GENERAL: "#general",
  CUISINE_LOGISTIQUE: "#cuisine-logistique",
  ANNONCES: "#annonces",
};

export type BadgeTone = "neutral" | "amber" | "emerald" | "coral";

export const STATUT_DEVIS_TONE: Record<StatutDevis, BadgeTone> = {
  BROUILLON: "neutral",
  EN_ATTENTE: "amber",
  ENVOYE: "amber",
  ACCEPTE: "emerald",
  REFUSE: "coral",
  EXPIRE: "coral",
};

export const STATUT_PRODUCTION_TONE: Record<StatutProduction, BadgeTone> = {
  A_PREPARER: "amber",
  EN_COURS: "amber",
  PRET: "emerald",
  LIVRE: "emerald",
  TERMINE: "emerald",
  ANNULE: "coral",
};

export const STATUT_PAIEMENT_TONE: Record<StatutPaiement, BadgeTone> = {
  EN_ATTENTE: "coral",
  ACOMPTE_VERSE: "amber",
  SOLDE_PAYE: "emerald",
};

export interface PublicParametres {
  nomGroupe: string;
  slogan: string;
  telephoneContact: string;
  numeroWhatsapp: string;
  emailContact: string;
  adresseBase: string;
  devisePrincipale: string;
  tauxAcompteDefaut: number;
  tauxTaxe: number;
  conditionsGenerales: string;
}
