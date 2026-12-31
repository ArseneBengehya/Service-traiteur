import { prisma } from "@/lib/prisma";
import { getPublicParametres } from "@/lib/parametres";
import { AdminCommandesManager } from "@/components/forms/AdminCommandesManager";

export const dynamic = "force-dynamic";

export default async function AdminCommandesPage() {
  const [parametres, rows] = await Promise.all([
    getPublicParametres(),
    prisma.commande.findMany({
      include: {
        client: {
          select: {
            nom: true,
            prenom: true,
            email: true,
            telephone: true,
            entreprise: true,
          },
        },
        devis: {
          include: {
            formulePlat: { select: { nom: true, prixParPlat: true } },
            lignes: {
              include: { plat: { select: { nom: true, uniteMesure: true } } },
            },
            options: { include: { option: { select: { nom: true } } } },
          },
        },
        paiements: { orderBy: { datePaiement: "desc" } },
      },
      orderBy: [{ devis: { dateEvenement: "asc" } }, { dateValidation: "desc" }],
    }),
  ]);

  const initialCommandes = rows.map((c) => ({
    ...c,
    montantTotal: Number(c.montantTotal),
    montantPaye: Number(c.montantPaye),
    dateValidation: c.dateValidation.toISOString(),
    devis: {
      ...c.devis,
      dateEvenement: c.devis.dateEvenement.toISOString(),
      remise: Number(c.devis.remise),
      totalHT: Number(c.devis.totalHT),
      totalTTC: Number(c.devis.totalTTC),
      prixParPlat: c.devis.prixParPlat !== null ? Number(c.devis.prixParPlat) : null,
      formulePlat: c.devis.formulePlat
        ? { ...c.devis.formulePlat, prixParPlat: Number(c.devis.formulePlat.prixParPlat) }
        : null,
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
    paiements: c.paiements.map((p) => ({
      ...p,
      montant: Number(p.montant),
      datePaiement: p.datePaiement.toISOString(),
    })),
  }));

  return (
    <AdminCommandesManager
      initialCommandes={initialCommandes}
      parametres={parametres}
    />
  );
}
