import { prisma } from "@/lib/prisma";
import type { PublicParametres } from "@/types";

export const DEFAULT_PARAMETRES: PublicParametres = {
  nomGroupe: "Les Bambochads",
  slogan: "Des saveurs qui rapprochent",
  telephoneContact: "+243990441823",
  numeroWhatsapp: "+243990441823",
  emailContact: "contact@etoile-traiteur.local",
  adresseBase: "Bukavu av. du gouverneur",
  devisePrincipale: "FC",
  tauxAcompteDefaut: 40,
  tauxTaxe: 16,
  conditionsGenerales:
    "Les devis sont valables 7 jours. Un acompte confirme la réservation.",
};

export async function getParametresGeneraux() {
  const row = await prisma.parametreGeneral.findFirst({
    orderBy: { id: "asc" },
    include: {
      updatedBy: {
        select: { id: true, nom: true, prenom: true, email: true, role: true },
      },
    },
  });

  if (!row) {
    return {
      id: null as number | null,
      ...DEFAULT_PARAMETRES,
      updatedBy: null,
      updatedAt: null as Date | null,
    };
  }

  return {
    id: row.id,
    nomGroupe: row.nomGroupe,
    slogan: row.slogan,
    telephoneContact: row.telephoneContact,
    numeroWhatsapp: row.numeroWhatsapp,
    emailContact: row.emailContact,
    adresseBase: row.adresseBase,
    devisePrincipale: row.devisePrincipale,
    tauxAcompteDefaut: row.tauxAcompteDefaut,
    tauxTaxe: Number(row.tauxTaxe),
    conditionsGenerales: row.conditionsGenerales,
    updatedBy: row.updatedBy,
    updatedAt: row.updatedAt,
  };
}

export async function getPublicParametres(): Promise<PublicParametres> {
  const data = await getParametresGeneraux();
  return {
    nomGroupe: data.nomGroupe,
    slogan: data.slogan,
    telephoneContact: data.telephoneContact,
    numeroWhatsapp: data.numeroWhatsapp,
    emailContact: data.emailContact,
    adresseBase: data.adresseBase,
    devisePrincipale: data.devisePrincipale,
    tauxAcompteDefaut: data.tauxAcompteDefaut,
    tauxTaxe: data.tauxTaxe,
    conditionsGenerales: data.conditionsGenerales,
  };
}
