"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { CreditCard, Download, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input, Select } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import { LocationMapCard } from "@/components/client/LocationMapCard";
import { downloadDocumentPdf } from "@/components/pdf/pdfGenerator";
import { cn, formatDateFr, formatMoney } from "@/lib/format";
import {
  METHODE_PAIEMENT_LABELS,
  STATUT_PAIEMENT_LABELS,
  STATUT_PAIEMENT_TONE,
  STATUT_PRODUCTION_LABELS,
  STATUT_PRODUCTION_TONE,
  TYPE_PAIEMENT_LABELS,
  type MethodePaiement,
  type PublicParametres,
  type StatutPaiement,
  type StatutProduction,
  type TypePaiement,
} from "@/types";

export interface AdminCommandeItem {
  id: number;
  reference: string;
  statutProduction: StatutProduction;
  statutPaiement: StatutPaiement;
  montantTotal: number;
  montantPaye: number;
  dateValidation: string;
  client: {
    nom: string;
    prenom: string;
    email: string;
    telephone: string;
    entreprise: string | null;
  };
  devis: {
    reference: string;
    typeEvenement: string;
    dateEvenement: string;
    heureLivraison: string;
    lieuEvenement: string;
    adresseNormalisee: string | null;
    latitude: number | null;
    longitude: number | null;
    nombreInvites: number;
    modeCreation: "CATALOGUE" | "SUR_MESURE_IA";
    formulePlat: { nom: string; prixParPlat: number } | null;
    prixParPlat: number | null;
    elementsDemandes: string[];
    fruitsDemandes: string[];
    resumeIA: string | null;
    remise: number;
    totalHT: number;
    totalTTC: number;
    notesClient: string;
    lignes: Array<{
      id: number;
      quantite: number;
      prixUnitaireApplique: number;
      sousTotal: number;
      plat: { nom: string; uniteMesure: string };
    }>;
    options: Array<{
      id: number;
      quantite: number;
      prixApplique: number;
      sousTotal: number;
      option: { nom: string };
    }>;
  };
  paiements: Array<{
    id: number;
    montant: number;
    devise: string;
    methode: MethodePaiement;
    referenceTransaction: string;
    typePaiement: TypePaiement;
    datePaiement: string;
  }>;
}

export function AdminCommandesManager({
  initialCommandes,
  parametres,
}: {
  initialCommandes: AdminCommandeItem[];
  parametres: PublicParametres;
}) {
  const router = useRouter();
  const toast = useToast();
  const [payTarget, setPayTarget] = useState<AdminCommandeItem | null>(null);
  const [payMontant, setPayMontant] = useState("");
  const [payMethode, setPayMethode] = useState<MethodePaiement>("MOBILE_MONEY");
  const [payType, setPayType] = useState<TypePaiement>("ACOMPTE");
  const [payRef, setPayRef] = useState("");
  const [saving, setSaving] = useState(false);

  // Récapitulatif production par date
  const productionByDate = useMemo(() => {
    const map = new Map<string, Map<string, { qty: number; unite: string }>>();
    for (const c of initialCommandes) {
      if (c.statutProduction === "ANNULE" || c.statutProduction === "TERMINE") continue;
      const day = c.devis.dateEvenement.slice(0, 10);
      if (!map.has(day)) map.set(day, new Map());
      const dishes = map.get(day)!;
      for (const l of c.devis.lignes) {
        const cur = dishes.get(l.plat.nom) ?? { qty: 0, unite: l.plat.uniteMesure };
        cur.qty += l.quantite;
        dishes.set(l.plat.nom, cur);
      }
    }
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [initialCommandes]);

  async function handleStatusChange(id: number, statutProduction: StatutProduction) {
    setSaving(true);
    try {
      const res = await fetch(`/api/commandes/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ statutProduction }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Mise à jour impossible.");
      toast.success("Statut de production mis à jour");
      router.refresh();
    } catch (err) {
      toast.error("Erreur", err instanceof Error ? err.message : "Veuillez réessayer.");
    } finally {
      setSaving(false);
    }
  }

  function openPayment(c: AdminCommandeItem) {
    const restant = Math.max(0, c.montantTotal - c.montantPaye);
    setPayTarget(c);
    setPayMontant(String(restant));
    setPayType(c.montantPaye === 0 ? "ACOMPTE" : "SOLDE");
    setPayRef(`TX-${Date.now().toString().slice(-6)}`);
  }

  async function handleAddPayment(e: FormEvent) {
    e.preventDefault();
    if (!payTarget) return;
    setSaving(true);
    try {
      const res = await fetch("/api/paiements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          commandeId: payTarget.id,
          montant: Number(payMontant),
          methode: payMethode,
          typePaiement: payType,
          referenceTransaction: payRef,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Enregistrement impossible.");
      toast.success("Paiement enregistré");
      setPayTarget(null);
      router.refresh();
    } catch (err) {
      toast.error("Erreur", err instanceof Error ? err.message : "Veuillez réessayer.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Récapitulatif quantités cuisine par date */}
      {productionByDate.length > 0 && (
        <Card className="space-y-3">
          <h2 className="text-base font-bold text-fg">
            Récapitulatif de production à préparer
          </h2>
          <div className="grid gap-3 md:grid-cols-2">
            {productionByDate.map(([day, dishes]) => (
              <div key={day} className="rounded-xl border border-border bg-bg p-3.5 space-y-1.5">
                <p className="text-xs font-bold text-ambre">{formatDateFr(day)}</p>
                {Array.from(dishes.entries()).map(([nom, info]) => (
                  <p key={nom} className="text-xs text-fg">
                    <strong>{info.qty}×</strong> {nom}{" "}
                    <span className="text-fg-muted">({info.unite})</span>
                  </p>
                ))}
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Liste des commandes */}
      <div className="space-y-4">
        {initialCommandes.map((c) => {
          const restant = Math.max(0, c.montantTotal - c.montantPaye);
          return (
            <Card key={c.id} className="space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-fg">{c.reference}</span>
                    <Badge tone={STATUT_PRODUCTION_TONE[c.statutProduction]}>
                      {STATUT_PRODUCTION_LABELS[c.statutProduction]}
                    </Badge>
                    <Badge tone={STATUT_PAIEMENT_TONE[c.statutPaiement]}>
                      {STATUT_PAIEMENT_LABELS[c.statutPaiement]}
                    </Badge>
                  </div>
                  <p className="text-sm text-fg-muted">
                    {c.client.prenom} {c.client.nom} · {c.devis.typeEvenement} ·{" "}
                    {formatDateFr(c.devis.dateEvenement)} à {c.devis.heureLivraison}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <select
                    value={c.statutProduction}
                    onChange={(e) =>
                      void handleStatusChange(c.id, e.target.value as StatutProduction)
                    }
                    disabled={saving}
                    className="rounded-xl border border-border-strong bg-bg px-3 py-1.5 text-xs font-semibold text-fg cursor-pointer"
                  >
                    {Object.entries(STATUT_PRODUCTION_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {c.devis.modeCreation === "SUR_MESURE_IA" &&
                (c.devis.elementsDemandes.length > 0 || c.devis.fruitsDemandes.length > 0) && (
                <div className="rounded-xl border border-ambre/35 bg-ambre/10 p-3 text-xs space-y-1.5">
                  <p className="font-bold text-ambre flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5" />
                    Menu sur mesure ({c.devis.nombreInvites} plats{c.devis.prixParPlat ? ` à ${formatMoney(c.devis.prixParPlat, parametres.devisePrincipale)}` : ""})
                  </p>
                  {c.devis.resumeIA && <p className="text-fg whitespace-pre-line">{c.devis.resumeIA}</p>}
                  {c.devis.fruitsDemandes.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <span className="text-[11px] font-bold text-emeraude">Fruits :</span>
                      {c.devis.fruitsDemandes.map((fruit) => (
                        <Badge key={fruit} tone="emerald">{fruit}</Badge>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <LocationMapCard
                lieu={c.devis.lieuEvenement}
                adresseNormalisee={c.devis.adresseNormalisee}
                latitude={c.devis.latitude}
                longitude={c.devis.longitude}
                heightClass="h-44"
              />

              <div className="grid grid-cols-3 gap-3 rounded-xl border border-border bg-bg p-3 text-xs">
                <div>
                  <span className="text-fg-muted block">Total</span>
                  <span className="font-bold text-fg">
                    {formatMoney(c.montantTotal, parametres.devisePrincipale)}
                  </span>
                </div>
                <div>
                  <span className="text-fg-muted block">Payé</span>
                  <span className="font-bold text-emeraude">
                    {formatMoney(c.montantPaye, parametres.devisePrincipale)}
                  </span>
                </div>
                <div>
                  <span className="text-fg-muted block">Solde restant</span>
                  <span className={cn("font-bold", restant > 0 ? "text-corail" : "text-emeraude")}>
                    {formatMoney(restant, parametres.devisePrincipale)}
                  </span>
                </div>
              </div>

              {c.paiements.length > 0 && (
                <div className="space-y-1 text-xs text-fg-muted">
                  {c.paiements.map((p) => (
                    <div key={p.id} className="flex justify-between">
                      <span>
                        {formatDateFr(p.datePaiement)} · {TYPE_PAIEMENT_LABELS[p.typePaiement]} ·{" "}
                        {METHODE_PAIEMENT_LABELS[p.methode]} ({p.referenceTransaction})
                      </span>
                      <span className="font-semibold text-emeraude">
                        {formatMoney(p.montant, p.devise)}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap justify-end gap-2 pt-3 border-t border-border">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    downloadDocumentPdf(
                      {
                        kind: "FACTURE",
                        reference: c.reference,
                        dateDocument: c.dateValidation,
                        statutProduction: c.statutProduction,
                        statutPaiement: c.statutPaiement,
                        typeEvenement: c.devis.typeEvenement,
                        dateEvenement: c.devis.dateEvenement,
                        heureLivraison: c.devis.heureLivraison,
                        lieuEvenement: c.devis.lieuEvenement,
                        nombreInvites: c.devis.nombreInvites,
                        client: c.client,
                        lignes:
                          c.devis.lignes.length > 0
                            ? c.devis.lignes.map((l) => ({
                                nom: l.plat.nom,
                                uniteMesure: l.plat.uniteMesure,
                                quantite: l.quantite,
                                prixUnitaireApplique: l.prixUnitaireApplique,
                                sousTotal: l.sousTotal,
                              }))
                            : c.devis.prixParPlat
                              ? [
                                  {
                                    nom: `Menu sur mesure (${c.devis.elementsDemandes.join(", ")}${c.devis.fruitsDemandes.length > 0 ? ` — Fruits : ${c.devis.fruitsDemandes.join(", ")}` : ""})`,
                                    uniteMesure: "par personne",
                                    quantite: c.devis.nombreInvites,
                                    prixUnitaireApplique: c.devis.prixParPlat,
                                    sousTotal: c.devis.prixParPlat * c.devis.nombreInvites,
                                  },
                                ]
                              : [],
                        options: c.devis.options.map((o) => ({
                          nom: o.option.nom,
                          quantite: o.quantite,
                          prixApplique: o.prixApplique,
                          sousTotal: o.sousTotal,
                        })),
                        remise: c.devis.remise,
                        totalHT: c.devis.totalHT,
                        totalTTC: c.devis.totalTTC,
                        montantPaye: c.montantPaye,
                        notesClient: c.devis.notesClient,
                        paiements: c.paiements,
                      },
                      parametres,
                    )
                  }
                >
                  <Download className="h-3.5 w-3.5" />
                  Facture PDF
                </Button>
                {restant > 0 && c.statutProduction !== "ANNULE" && (
                  <Button variant="emerald" size="sm" onClick={() => openPayment(c)}>
                    <CreditCard className="h-3.5 w-3.5" />
                    Enregistrer un paiement
                  </Button>
                )}
              </div>
            </Card>
          );
        })}
      </div>

      <Modal
        open={Boolean(payTarget)}
        onClose={() => setPayTarget(null)}
        title={`Enregistrer un paiement — ${payTarget?.reference ?? ""}`}
      >
        {payTarget && (
          <form onSubmit={handleAddPayment} className="space-y-4">
            <Input
              label={`Montant (${parametres.devisePrincipale})`}
              type="number"
              min={1}
              step="0.01"
              value={payMontant}
              onChange={(e) => setPayMontant(e.target.value)}
              required
            />
            <div className="grid sm:grid-cols-2 gap-3">
              <Select
                label="Méthode"
                value={payMethode}
                onChange={(e) => setPayMethode(e.target.value as MethodePaiement)}
              >
                <option value="MOBILE_MONEY">Mobile Money</option>
                <option value="CARTE_BANCAIRE">Carte bancaire</option>
                <option value="VIREMENT">Virement</option>
                <option value="ESPECES">Espèces</option>
              </Select>
              <Select
                label="Type"
                value={payType}
                onChange={(e) => setPayType(e.target.value as TypePaiement)}
              >
                <option value="ACOMPTE">Acompte</option>
                <option value="SOLDE">Solde</option>
                <option value="TOTAL">Total</option>
              </Select>
            </div>
            <Input
              label="Référence transaction"
              value={payRef}
              onChange={(e) => setPayRef(e.target.value)}
              required
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setPayTarget(null)}>
                Annuler
              </Button>
              <Button type="submit" variant="emerald" loading={saving}>
                Enregistrer
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
