import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getPublicParametres } from "@/lib/parametres";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { formatDateFr, formatMoney } from "@/lib/format";
import {
  STATUT_DEVIS_LABELS,
  STATUT_DEVIS_TONE,
  STATUT_PRODUCTION_LABELS,
  STATUT_PRODUCTION_TONE,
} from "@/types";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const [parametres, devisAll, commandesAll, membresActifs] = await Promise.all([
    getPublicParametres(),
    prisma.devis.findMany({
      include: { client: { select: { nom: true, prenom: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.commande.findMany({
      include: {
        devis: { select: { dateEvenement: true, typeEvenement: true } },
        client: { select: { nom: true, prenom: true } },
      },
      orderBy: { dateValidation: "desc" },
    }),
    prisma.user.count({ where: { role: "MEMBRE", estActif: true } }),
  ]);

  const totalCA = commandesAll
    .filter((c) => c.statutProduction !== "ANNULE")
    .reduce((sum, c) => sum + Number(c.montantTotal), 0);
  const totalEncaisse = commandesAll
    .filter((c) => c.statutProduction !== "ANNULE")
    .reduce((sum, c) => sum + Number(c.montantPaye), 0);
  const devisEnAttente = devisAll.filter((d) => d.statut === "EN_ATTENTE").length;
  const commandesAVenir = commandesAll.filter((c) =>
    ["A_PREPARER", "EN_COURS", "PRET"].includes(c.statutProduction),
  ).length;
  const conversion =
    devisAll.length > 0
      ? Math.round((commandesAll.length / devisAll.length) * 100)
      : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ambre/40 bg-ambre/10 p-4">
        <div>
          <p className="text-sm font-bold text-fg">Catalogue & menus</p>
          <p className="text-xs text-fg-muted">
            Ajoutez ou modifiez vos plats, prix, photos et catégories en un clic.
          </p>
        </div>
        <Link
          href="/admin/menus"
          className="inline-flex items-center justify-center rounded-xl bg-ambre px-4 py-2 text-sm font-semibold text-blanc hover:bg-ambre/90 transition-colors whitespace-nowrap"
        >
          + Ajouter / gérer les menus
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <p className="text-xs text-fg-muted">Chiffre d&apos;affaires commandes</p>
          <p className="text-2xl font-extrabold text-ambre mt-1">
            {formatMoney(totalCA, parametres.devisePrincipale)}
          </p>
          <p className="text-[11px] text-emeraude mt-1">
            Encaissé : {formatMoney(totalEncaisse, parametres.devisePrincipale)}
          </p>
        </Card>
        <Card>
          <p className="text-xs text-fg-muted">Devis en attente</p>
          <p className="text-2xl font-extrabold text-fg mt-1">{devisEnAttente}</p>
          <p className="text-[11px] text-fg-muted mt-1">Sur {devisAll.length} devis</p>
        </Card>
        <Card>
          <p className="text-xs text-fg-muted">Commandes actives</p>
          <p className="text-2xl font-extrabold text-emeraude mt-1">{commandesAVenir}</p>
          <p className="text-[11px] text-fg-muted mt-1">
            Taux de conversion : {conversion}%
          </p>
        </Card>
        <Card>
          <p className="text-xs text-fg-muted">Membres actifs</p>
          <p className="text-2xl font-extrabold text-fg mt-1">{membresActifs}</p>
          <p className="text-[11px] text-fg-muted mt-1">Équipe opérationnelle</p>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-fg">Derniers devis</h2>
            <Link href="/admin/devis" className="text-xs font-semibold text-ambre hover:underline">
              Tout gérer
            </Link>
          </div>
          <div className="space-y-2.5">
            {devisAll.slice(0, 5).map((d) => (
              <div
                key={d.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-border bg-bg p-3 text-sm"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-fg truncate">
                    {d.reference} · {d.client.prenom} {d.client.nom}
                  </p>
                  <p className="text-xs text-fg-muted">
                    {d.typeEvenement} · {formatDateFr(d.dateEvenement)}
                  </p>
                </div>
                <Badge tone={STATUT_DEVIS_TONE[d.statut]}>
                  {STATUT_DEVIS_LABELS[d.statut]}
                </Badge>
              </div>
            ))}
          </div>
        </Card>

        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-fg">Commandes récentes</h2>
            <Link href="/admin/commandes" className="text-xs font-semibold text-ambre hover:underline">
              Tout gérer
            </Link>
          </div>
          <div className="space-y-2.5">
            {commandesAll.slice(0, 5).map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-border bg-bg p-3 text-sm"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-fg truncate">
                    {c.reference} · {c.client.prenom} {c.client.nom}
                  </p>
                  <p className="text-xs text-fg-muted">
                    {c.devis.typeEvenement} · {formatDateFr(c.devis.dateEvenement)}
                  </p>
                </div>
                <Badge tone={STATUT_PRODUCTION_TONE[c.statutProduction]}>
                  {STATUT_PRODUCTION_LABELS[c.statutProduction]}
                </Badge>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
