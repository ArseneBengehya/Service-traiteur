import { prisma } from "@/lib/prisma";
import { getPublicParametres } from "@/lib/parametres";
import { AdminDevisManager } from "@/components/forms/AdminDevisManager";

export const dynamic = "force-dynamic";

export default async function AdminDevisPage() {
  const [parametres, rows] = await Promise.all([
    getPublicParametres(),
    prisma.devis.findMany({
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
          include: { plat: { select: { id: true, nom: true, uniteMesure: true } } },
        },
        formulePlat: {
          select: { id: true, nom: true, prixParPlat: true, maxNourritures: true },
        },
        options: { include: { option: { select: { id: true, nom: true } } } },
        commande: { select: { id: true, reference: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const initialDevis = rows.map((d) => ({
    ...d,
    dateEvenement: d.dateEvenement.toISOString(),
    createdAt: d.createdAt.toISOString(),
    remise: Number(d.remise),
    totalHT: Number(d.totalHT),
    totalTTC: Number(d.totalTTC),
    prixParPlat: d.prixParPlat !== null ? Number(d.prixParPlat) : null,
    formulePlat: d.formulePlat
      ? { ...d.formulePlat, prixParPlat: Number(d.formulePlat.prixParPlat) }
      : null,
    lignes: d.lignes.map((l) => ({
      ...l,
      prixUnitaireApplique: Number(l.prixUnitaireApplique),
      sousTotal: Number(l.sousTotal),
    })),
    options: d.options.map((o) => ({
      ...o,
      prixApplique: Number(o.prixApplique),
      sousTotal: Number(o.sousTotal),
    })),
  }));

  return <AdminDevisManager initialDevis={initialDevis} parametres={parametres} />;
}
