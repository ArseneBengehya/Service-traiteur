import { Lock } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getPublicParametres } from "@/lib/parametres";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { formatDateFr, formatMoney } from "@/lib/format";
import { CATEGORIE_SERVICE_LABELS, TYPE_TARIFICATION_LABELS } from "@/types";

export const dynamic = "force-dynamic";

export default async function MembreConfigurationsPage() {
  const [parametres, categories, plats, services, datesBloquees, formules] = await Promise.all([
    getPublicParametres(),
    prisma.category.findMany({ orderBy: [{ ordreAffichage: "asc" }, { nom: "asc" }] }),
    prisma.plat.findMany({
      include: { category: { select: { nom: true } }, allergenes: true },
      orderBy: [{ category: { ordreAffichage: "asc" } }, { nom: "asc" }],
    }),
    prisma.optionService.findMany({ orderBy: [{ categorieService: "asc" }, { nom: "asc" }] }),
    prisma.dateBloquee.findMany({ orderBy: { date: "asc" } }),
    prisma.formulePlat.findMany({ orderBy: [{ prixParPlat: "asc" }, { nom: "asc" }] }),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="neutral">
          <Lock className="h-3 w-3" />
          Défini par l&apos;administration — lecture seule
        </Badge>
      </div>

      {/* Règles générales */}
      <Card className="space-y-3">
        <h2 className="text-lg font-bold text-fg">Règles générales du groupe</h2>
        <div className="grid gap-3 sm:grid-cols-3 text-sm">
          <div className="rounded-xl border border-border bg-bg p-3">
            <p className="text-xs text-fg-muted">Devise principale</p>
            <p className="font-bold text-fg">{parametres.devisePrincipale}</p>
          </div>
          <div className="rounded-xl border border-border bg-bg p-3">
            <p className="text-xs text-fg-muted">Taux d&apos;acompte par défaut</p>
            <p className="font-bold text-ambre">{parametres.tauxAcompteDefaut}%</p>
          </div>
          <div className="rounded-xl border border-border bg-bg p-3">
            <p className="text-xs text-fg-muted">Taxe</p>
            <p className="font-bold text-fg">{parametres.tauxTaxe}%</p>
          </div>
        </div>
      </Card>

      {/* Catégories & plats */}
      <Card className="space-y-4">
        <h2 className="text-lg font-bold text-fg">
          Catégories ({categories.length}) & Plats ({plats.length})
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs uppercase text-fg-muted">
                <th className="py-2.5 pr-4">Catégorie</th>
                <th className="py-2.5 pr-4">Plat</th>
                <th className="py-2.5 pr-4">Prix</th>
                <th className="py-2.5 pr-4">Unité</th>
                <th className="py-2.5 pr-4">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {plats.map((p) => (
                <tr key={p.id}>
                  <td className="py-3 pr-4 text-fg-muted">{p.category.nom}</td>
                  <td className="py-3 pr-4 font-medium text-fg">{p.nom}</td>
                  <td className="py-3 pr-4 font-semibold text-ambre">
                    {formatMoney(Number(p.prixUnitaire), parametres.devisePrincipale)}
                  </td>
                  <td className="py-3 pr-4 text-fg-muted">{p.uniteMesure}</td>
                  <td className="py-3 pr-4">
                    <Badge tone={p.estDisponible ? "emerald" : "coral"}>
                      {p.estDisponible ? "Disponible" : "Indisponible"}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Services */}
      <Card className="space-y-4">
        <h2 className="text-lg font-bold text-fg">Services & logistique ({services.length})</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {services.map((s) => (
            <div
              key={s.id}
              className="rounded-xl border border-border bg-bg p-3.5 flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="font-semibold text-sm text-fg">{s.nom}</p>
                <p className="text-xs text-fg-muted">
                  {CATEGORIE_SERVICE_LABELS[s.categorieService]} ·{" "}
                  {TYPE_TARIFICATION_LABELS[s.typeTarification]}
                </p>
              </div>
              <span className="font-bold text-sm text-ambre shrink-0">
                {formatMoney(Number(s.prix), parametres.devisePrincipale)}
              </span>
            </div>
          ))}
        </div>
      </Card>

      {/* Formules de plat */}
      <Card className="space-y-4">
        <div className="space-y-1">
          <h2 className="text-lg font-bold text-fg">
            Formules de plat ({formules.length})
          </h2>
          <p className="text-xs text-fg-muted">
            Toutes les nourritures sont autorisées sur chaque formule. Seule la limite maximale de nourritures différentes s&apos;applique (les fruits sont précisés séparément).
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {formules.map((f) => (
            <div key={f.id} className="rounded-xl border border-border bg-bg p-3.5 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-sm text-ambre">
                  {formatMoney(Number(f.prixParPlat), parametres.devisePrincipale)}
                </span>
                <Badge tone="emerald">Max {f.maxNourritures}</Badge>
              </div>
              <p className="text-xs font-semibold text-fg">{f.nom}</p>
              {f.description && <p className="text-[11px] text-fg-muted">{f.description}</p>}
            </div>
          ))}
        </div>
      </Card>

      {/* Dates bloquées */}
      <Card className="space-y-3">
        <h2 className="text-lg font-bold text-fg">Dates bloquées</h2>
        <div className="flex flex-wrap gap-2">
          {datesBloquees.length === 0 ? (
            <p className="text-sm text-fg-muted">Aucune date bloquée.</p>
          ) : (
            datesBloquees.map((d) => (
              <Badge key={d.id} tone="coral">
                {formatDateFr(d.date)} · {d.motif}
              </Badge>
            ))
          )}
        </div>
      </Card>
    </div>
  );
}
