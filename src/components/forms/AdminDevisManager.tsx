"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2, Download, PencilLine, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Drawer } from "@/components/ui/Drawer";
import { Input, Select, Textarea } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { LocationMapCard } from "@/components/client/LocationMapCard";
import { downloadDocumentPdf } from "@/components/pdf/pdfGenerator";
import { formatDateFr, formatMoney } from "@/lib/format";
import {
  STATUT_DEVIS_LABELS,
  STATUT_DEVIS_TONE,
  type PublicParametres,
  type StatutDevis,
} from "@/types";

export interface AdminDevisItem {
  id: number;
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
  formulePlat: { id: number; nom: string; prixParPlat: number; maxNourritures: number } | null;
  prixParPlat: number | null;
  demandeTexteLibre: string | null;
  elementsDemandes: string[];
  fruitsDemandes: string[];
  resumeIA: string | null;
  alertesIA: string[];
  statut: StatutDevis;
  remise: number;
  totalHT: number;
  totalTTC: number;
  notesClient: string;
  notesInternes: string;
  createdAt: string;
  client: {
    id: number;
    nom: string;
    prenom: string;
    email: string;
    telephone: string;
    entreprise: string | null;
  };
  lignes: Array<{
    id: number;
    quantite: number;
    prixUnitaireApplique: number;
    sousTotal: number;
    plat: { id: number; nom: string; uniteMesure: string };
  }>;
  options: Array<{
    id: number;
    quantite: number;
    prixApplique: number;
    sousTotal: number;
    option: { id: number; nom: string };
  }>;
  commande: { id: number; reference: string } | null;
}

export function AdminDevisManager({
  initialDevis,
  parametres,
}: {
  initialDevis: AdminDevisItem[];
  parametres: PublicParametres;
}) {
  const router = useRouter();
  const toast = useToast();
  const [filterStatut, setFilterStatut] = useState<string>("ALL");
  const [selected, setSelected] = useState<AdminDevisItem | null>(null);
  const [statut, setStatut] = useState<StatutDevis>("EN_ATTENTE");
  const [remise, setRemise] = useState("0");
  const [notesInternes, setNotesInternes] = useState("");
  const [saving, setSaving] = useState(false);

  const visible =
    filterStatut === "ALL"
      ? initialDevis
      : initialDevis.filter((d) => d.statut === filterStatut);

  function openEdit(d: AdminDevisItem) {
    setSelected(d);
    setStatut(d.statut);
    setRemise(String(d.remise));
    setNotesInternes(d.notesInternes);
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/devis/${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          statut,
          remise: Number(remise) || 0,
          notesInternes,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Mise à jour impossible.");
      toast.success("Devis mis à jour", selected.reference);
      setSelected(null);
      router.refresh();
    } catch (err) {
      toast.error("Erreur", err instanceof Error ? err.message : "Veuillez réessayer.");
    } finally {
      setSaving(false);
    }
  }

  async function handleConvert(d: AdminDevisItem) {
    setSaving(true);
    try {
      const res = await fetch(`/api/devis/${d.id}/convertir`, { method: "POST" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Conversion impossible.");
      toast.success("Commande créée", `Référence : ${json.commande.reference}`);
      setSelected(null);
      router.refresh();
    } catch (err) {
      toast.error("Erreur", err instanceof Error ? err.message : "Veuillez réessayer.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Select
          value={filterStatut}
          onChange={(e) => setFilterStatut(e.target.value)}
          className="w-56"
        >
          <option value="ALL">Tous les statuts ({initialDevis.length})</option>
          {Object.entries(STATUT_DEVIS_LABELS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </Select>
      </div>

      <div className="space-y-3">
        {visible.length === 0 ? (
          <Card className="py-10 text-center text-sm text-fg-muted">
            Aucun devis ne correspond à ce filtre.
          </Card>
        ) : (
          visible.map((d) => (
            <Card key={d.id} className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-fg">{d.reference}</span>
                    {d.modeCreation === "SUR_MESURE_IA" && (
                      <Badge tone="amber">
                        <Sparkles className="h-3 w-3" />
                        IA Sur mesure
                      </Badge>
                    )}
                    <Badge tone={STATUT_DEVIS_TONE[d.statut]}>
                      {STATUT_DEVIS_LABELS[d.statut]}
                    </Badge>
                    {d.commande && (
                      <Badge tone="emerald">{d.commande.reference}</Badge>
                    )}
                  </div>
                  <p className="text-sm text-fg-muted">
                    {d.client.prenom} {d.client.nom} ({d.client.telephone}) ·{" "}
                    {d.typeEvenement} · {d.nombreInvites} plats ·{" "}
                    {formatDateFr(d.dateEvenement)}
                  </p>
                  {d.modeCreation === "SUR_MESURE_IA" && d.resumeIA && (
                    <div className="mt-2 rounded-xl border border-ambre/35 bg-ambre/10 px-3 py-2 text-xs text-fg whitespace-pre-line">
                      {d.resumeIA}
                    </div>
                  )}
                  {d.modeCreation === "SUR_MESURE_IA" && d.fruitsDemandes.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-bold text-emeraude">Fruits :</span>
                      {d.fruitsDemandes.map((fruit) => (
                        <Badge key={fruit} tone="emerald">{fruit}</Badge>
                      ))}
                    </div>
                  )}
                  {d.alertesIA && d.alertesIA.length > 0 && (
                    <div className="mt-1.5 rounded-xl border border-corail/35 bg-corail/10 px-3 py-2 text-xs text-corail space-y-0.5">
                      <p className="font-bold flex items-center gap-1">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        Alertes IA signalées au client :
                      </p>
                      {d.alertesIA.map((a, idx) => (
                        <p key={idx}>• {a}</p>
                      ))}
                    </div>
                  )}
                </div>
                <div className="text-left sm:text-right">
                  <p className="text-xs text-fg-muted">Total TTC</p>
                  <p className="text-lg font-bold text-ambre">
                    {formatMoney(d.totalTTC, parametres.devisePrincipale)}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap justify-end gap-2 pt-3 border-t border-border">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    downloadDocumentPdf(
                      {
                        kind: "DEVIS",
                        reference: d.reference,
                        dateDocument: d.createdAt,
                        statutDevis: d.statut,
                        typeEvenement: d.typeEvenement,
                        dateEvenement: d.dateEvenement,
                        heureLivraison: d.heureLivraison,
                        lieuEvenement: d.lieuEvenement,
                        nombreInvites: d.nombreInvites,
                        client: d.client,
                        lignes:
                          d.lignes.length > 0
                            ? d.lignes.map((l) => ({
                                nom: l.plat.nom,
                                uniteMesure: l.plat.uniteMesure,
                                quantite: l.quantite,
                                prixUnitaireApplique: l.prixUnitaireApplique,
                                sousTotal: l.sousTotal,
                              }))
                            : d.prixParPlat
                              ? [
                                  {
                                    nom: `Menu sur mesure (${d.elementsDemandes.join(", ")}${d.fruitsDemandes.length > 0 ? ` — Fruits : ${d.fruitsDemandes.join(", ")}` : ""})`,
                                    uniteMesure: "par personne",
                                    quantite: d.nombreInvites,
                                    prixUnitaireApplique: d.prixParPlat,
                                    sousTotal: d.prixParPlat * d.nombreInvites,
                                  },
                                ]
                              : [],
                        options: d.options.map((o) => ({
                          nom: o.option.nom,
                          quantite: o.quantite,
                          prixApplique: o.prixApplique,
                          sousTotal: o.sousTotal,
                        })),
                        remise: d.remise,
                        totalHT: d.totalHT,
                        totalTTC: d.totalTTC,
                        notesClient: d.notesClient,
                      },
                      parametres,
                    )
                  }
                >
                  <Download className="h-3.5 w-3.5" />
                  PDF
                </Button>
                <Button variant="outline" size="sm" onClick={() => openEdit(d)}>
                  <PencilLine className="h-3.5 w-3.5" />
                  Gérer
                </Button>
                {!d.commande && d.statut !== "REFUSE" && d.statut !== "EXPIRE" && (
                  <Button
                    variant="emerald"
                    size="sm"
                    onClick={() => handleConvert(d)}
                    loading={saving}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Convertir en commande
                  </Button>
                )}
              </div>
            </Card>
          ))
        )}
      </div>

      <Drawer
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `Piloter ${selected.reference}` : ""}
        subtitle={
          selected
            ? `${selected.client.prenom} ${selected.client.nom} · ${selected.lieuEvenement}`
            : undefined
        }
      >
        {selected && (
          <form onSubmit={handleSave} className="space-y-4">
            <LocationMapCard
              lieu={selected.lieuEvenement}
              adresseNormalisee={selected.adresseNormalisee}
              latitude={selected.latitude}
              longitude={selected.longitude}
              heightClass="h-44"
            />

            {selected.modeCreation === "SUR_MESURE_IA" && (
              <div className="space-y-2 rounded-xl border border-ambre/40 bg-ambre/10 p-3.5 text-xs">
                <p className="font-bold text-ambre flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5" />
                  Commande structurée par l&apos;IA
                </p>
                {selected.resumeIA && (
                  <p className="text-fg whitespace-pre-line">{selected.resumeIA}</p>
                )}
                {selected.elementsDemandes.length > 0 && (
                  <div className="space-y-1 pt-1">
                    <p className="text-[11px] font-bold uppercase text-fg-muted">Nourritures</p>
                    <div className="flex flex-wrap gap-1.5">
                      {selected.elementsDemandes.map((el) => (
                        <Badge key={el} tone="neutral">{el}</Badge>
                      ))}
                    </div>
                  </div>
                )}
                {selected.fruitsDemandes.length > 0 && (
                  <div className="space-y-1 pt-1">
                    <p className="text-[11px] font-bold uppercase text-emeraude">Fruits</p>
                    <div className="flex flex-wrap gap-1.5">
                      {selected.fruitsDemandes.map((fruit) => (
                        <Badge key={fruit} tone="emerald">{fruit}</Badge>
                      ))}
                    </div>
                  </div>
                )}
                {selected.demandeTexteLibre && (
                  <p className="text-fg-muted italic pt-1 border-t border-border">
                    Texte original : « {selected.demandeTexteLibre} »
                  </p>
                )}
              </div>
            )}

            <div className="space-y-1.5 rounded-xl border border-border bg-surface p-3 text-xs">
              <p className="font-bold text-fg">Lignes du devis</p>
              {selected.lignes.length === 0 && selected.prixParPlat ? (
                <div className="flex justify-between">
                  <span>
                    {selected.nombreInvites}× {selected.formulePlat?.nom ?? "Menu sur mesure"}
                  </span>
                  <span>{formatMoney(selected.nombreInvites * selected.prixParPlat, parametres.devisePrincipale)}</span>
                </div>
              ) : (
                selected.lignes.map((l) => (
                  <div key={l.id} className="flex justify-between">
                    <span>{l.quantite}× {l.plat.nom}</span>
                    <span>{formatMoney(l.sousTotal, parametres.devisePrincipale)}</span>
                  </div>
                ))
              )}
              {selected.options.map((o) => (
                <div key={o.id} className="flex justify-between text-fg-muted">
                  <span>{o.quantite}× {o.option.nom}</span>
                  <span>{formatMoney(o.sousTotal, parametres.devisePrincipale)}</span>
                </div>
              ))}
            </div>

            <Select
              label="Statut du devis"
              value={statut}
              onChange={(e) => setStatut(e.target.value as StatutDevis)}
            >
              {Object.entries(STATUT_DEVIS_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </Select>

            <Input
              label={`Remise HT (${parametres.devisePrincipale})`}
              type="number"
              min={0}
              step="0.01"
              value={remise}
              onChange={(e) => setRemise(e.target.value)}
            />

            <Textarea
              label="Notes internes (équipe uniquement)"
              value={notesInternes}
              onChange={(e) => setNotesInternes(e.target.value)}
              rows={4}
            />

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setSelected(null)}>
                Fermer
              </Button>
              <Button type="submit" variant="primary" loading={saving}>
                Enregistrer
              </Button>
            </div>
          </form>
        )}
      </Drawer>
    </div>
  );
}
