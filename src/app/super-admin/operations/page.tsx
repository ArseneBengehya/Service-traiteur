import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getPublicParametres } from "@/lib/parametres";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { formatDateFr, formatMoney } from "@/lib/format";
import {
  METHODE_PAIEMENT_LABELS,
  STATUT_DEVIS_LABELS,
  STATUT_DEVIS_TONE,
  STATUT_PAIEMENT_LABELS,
  STATUT_PAIEMENT_TONE,
  STATUT_PRODUCTION_LABELS,
  STATUT_PRODUCTION_TONE,
  TYPE_PAIEMENT_LABELS,
} from "@/types";

export const dynamic = "force-dynamic";

export default async function SuperAdminOperationsPage() {
  const [parametres, devis, commandes, paiements] = await Promise.all([
    getPublicParametres(),
    prisma.devis.findMany({
      include: { client: { select: { nom: true, prenom: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.commande.findMany({
      include: { client: { select: { nom: true, prenom: true } } },
      orderBy: { dateValidation: "desc" },
    }),
    prisma.paiement.findMany({
      include: { commande: { select: { reference: true } } },
      orderBy: { datePaiement: "desc" },
    }),
  ]);

  return (
    <div className="space-y-6">
      <Card className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-fg">Audit des devis ({devis.length})</h2>
          <Link href="/admin/devis" className="text-xs font-semibold text-ambre hover:underline">
            Intervenir côté Admin
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs uppercase text-fg-muted">
                <th className="py-2 pr-4">Réf.</th>
                <th className="py-2 pr-4">Client</th>
                <th className="py-2 pr-4">Événement</th>
                <th className="py-2 pr-4">Total TTC</th>
                <th className="py-2 pr-4">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {devis.map((d) => (
                <tr key={d.id}>
                  <td className="py-2.5 pr-4 font-semibold whitespace-nowrap">{d.reference}</td>
                  <td className="py-2.5 pr-4 whitespace-nowrap">{d.client.prenom} {d.client.nom}</td>
                  <td className="py-2.5 pr-4 text-fg-muted whitespace-nowrap">{d.typeEvenement} · {formatDateFr(d.dateEvenement)}</td>
                  <td className="py-2.5 pr-4 font-semibold text-ambre whitespace-nowrap">
                    {formatMoney(Number(d.totalTTC), parametres.devisePrincipale)}
                  </td>
                  <td className="py-2.5 pr-4 whitespace-nowrap">
                    <Badge tone={STATUT_DEVIS_TONE[d.statut]}>{STATUT_DEVIS_LABELS[d.statut]}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-fg">Audit des commandes ({commandes.length})</h2>
          <Link href="/admin/commandes" className="text-xs font-semibold text-ambre hover:underline">
            Intervenir côté Admin
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs uppercase text-fg-muted">
                <th className="py-2 pr-4">Réf.</th>
                <th className="py-2 pr-4">Client</th>
                <th className="py-2 pr-4">Production</th>
                <th className="py-2 pr-4">Paiement</th>
                <th className="py-2 pr-4">Payé / Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {commandes.map((c) => (
                <tr key={c.id}>
                  <td className="py-2.5 pr-4 font-semibold whitespace-nowrap">{c.reference}</td>
                  <td className="py-2.5 pr-4 whitespace-nowrap">{c.client.prenom} {c.client.nom}</td>
                  <td className="py-2.5 pr-4 whitespace-nowrap">
                    <Badge tone={STATUT_PRODUCTION_TONE[c.statutProduction]}>
                      {STATUT_PRODUCTION_LABELS[c.statutProduction]}
                    </Badge>
                  </td>
                  <td className="py-2.5 pr-4 whitespace-nowrap">
                    <Badge tone={STATUT_PAIEMENT_TONE[c.statutPaiement]}>
                      {STATUT_PAIEMENT_LABELS[c.statutPaiement]}
                    </Badge>
                  </td>
                  <td className="py-2.5 pr-4 text-xs whitespace-nowrap">
                    <span className="font-semibold text-emeraude">
                      {formatMoney(Number(c.montantPaye), parametres.devisePrincipale)}
                    </span>{" "}
                    / {formatMoney(Number(c.montantTotal), parametres.devisePrincipale)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="space-y-4">
        <h2 className="text-lg font-bold text-fg">
          Journal des encaissements ({paiements.length})
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs uppercase text-fg-muted">
                <th className="py-2 pr-4">Date</th>
                <th className="py-2 pr-4">Commande</th>
                <th className="py-2 pr-4">Type</th>
                <th className="py-2 pr-4">Méthode</th>
                <th className="py-2 pr-4">Transaction</th>
                <th className="py-2 pr-4">Montant</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {paiements.map((p) => (
                <tr key={p.id}>
                  <td className="py-2.5 pr-4 text-fg-muted">{formatDateFr(p.datePaiement, true)}</td>
                  <td className="py-2.5 pr-4 font-semibold">{p.commande.reference}</td>
                  <td className="py-2.5 pr-4">{TYPE_PAIEMENT_LABELS[p.typePaiement]}</td>
                  <td className="py-2.5 pr-4">{METHODE_PAIEMENT_LABELS[p.methode]}</td>
                  <td className="py-2.5 pr-4 text-xs text-fg-muted">{p.referenceTransaction}</td>
                  <td className="py-2.5 pr-4 font-bold text-emeraude">
                    {formatMoney(Number(p.montant), p.devise)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
