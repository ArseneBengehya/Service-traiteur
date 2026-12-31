"use client";

import { useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  Download,
  FileText,
  Plus,
  UserCircle2,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Drawer } from "@/components/ui/Drawer";
import { Input, Select } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import { ContactActions } from "@/components/client/ContactActions";
import { LocationMapCard } from "@/components/client/LocationMapCard";
import { ImageUploader } from "@/components/forms/ImageUploader";
import { downloadDocumentPdf } from "@/components/pdf/pdfGenerator";
import { cn, formatDateFr, formatMoney } from "@/lib/format";
import {
  METHODE_PAIEMENT_LABELS,
  STATUT_DEVIS_LABELS,
  STATUT_DEVIS_TONE,
  STATUT_PAIEMENT_LABELS,
  STATUT_PAIEMENT_TONE,
  STATUT_PRODUCTION_LABELS,
  STATUT_PRODUCTION_TONE,
  TYPE_PAIEMENT_LABELS,
  type MethodePaiement,
  type PublicParametres,
  type SessionUser,
  type StatutDevis,
  type StatutPaiement,
  type StatutProduction,
  type TypePaiement,
} from "@/types";

export interface ClientDevisItem {
  id: number;
  reference: string;
  typeEvenement: string;
  dateEvenement: string;
  heureLivraison: string;
  lieuEvenement: string;
  adresseNormalisee?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  nombreInvites: number;
  modeCreation?: "CATALOGUE" | "SUR_MESURE_IA";
  prixParPlat?: number | null;
  elementsDemandes?: string[];
  fruitsDemandes?: string[];
  resumeIA?: string | null;
  statut: StatutDevis;
  remise: number;
  totalHT: number;
  totalTTC: number;
  notesClient: string;
  createdAt: string;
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

export interface ClientCommandeItem {
  id: number;
  reference: string;
  statutProduction: StatutProduction;
  statutPaiement: StatutPaiement;
  montantTotal: number;
  montantPaye: number;
  dateValidation: string;
  devis: {
    reference: string;
    typeEvenement: string;
    dateEvenement: string;
    heureLivraison: string;
    lieuEvenement: string;
    adresseNormalisee?: string | null;
    latitude?: number | null;
    longitude?: number | null;
    nombreInvites: number;
    modeCreation?: "CATALOGUE" | "SUR_MESURE_IA";
    prixParPlat?: number | null;
    elementsDemandes?: string[];
    fruitsDemandes?: string[];
    resumeIA?: string | null;
    remise: number;
    totalHT: number;
    totalTTC: number;
    notesClient: string;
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

interface MonCompteClientProps {
  user: SessionUser;
  parametres: PublicParametres;
  initialDevis: ClientDevisItem[];
  initialCommandes: ClientCommandeItem[];
}

export function MonCompteClient({
  user,
  parametres,
  initialDevis,
  initialCommandes,
}: MonCompteClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const toast = useToast();
  const deniedChat = searchParams.get("denied") === "chat";
  const initialTab = searchParams.get("tab");

  const [tab, setTab] = useState<"devis" | "commandes" | "profil">(
    initialTab === "profil"
      ? "profil"
      : initialTab === "commandes"
        ? "commandes"
        : "devis",
  );
  const [selectedDevis, setSelectedDevis] = useState<ClientDevisItem | null>(null);
  const [acceptingId, setAcceptingId] = useState<number | null>(null);

  // Paiement modal
  const [payCommande, setPayCommande] = useState<ClientCommandeItem | null>(null);
  const [payMontant, setPayMontant] = useState("");
  const [payMethode, setPayMethode] = useState<MethodePaiement>("MOBILE_MONEY");
  const [payType, setPayType] = useState<TypePaiement>("ACOMPTE");
  const [payRef, setPayRef] = useState("");
  const [paying, setPaying] = useState(false);

  // Profil
  const [prenom, setPrenom] = useState(user.prenom);
  const [nom, setNom] = useState(user.nom);
  const [telephone, setTelephone] = useState(user.telephone);
  const [entreprise, setEntreprise] = useState(user.entreprise ?? "");
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl ?? "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  async function handleAcceptDevis(devis: ClientDevisItem) {
    setAcceptingId(devis.id);
    try {
      const res = await fetch(`/api/devis/${devis.id}/convertir`, { method: "POST" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Impossible de valider ce devis.");
      toast.success(
        "Commande confirmée",
        `Référence ${json.commande.reference}. Vous pouvez verser votre acompte.`,
      );
      setSelectedDevis(null);
      setTab("commandes");
      router.refresh();
    } catch (err) {
      toast.error("Erreur", err instanceof Error ? err.message : "Veuillez réessayer.");
    } finally {
      setAcceptingId(null);
    }
  }

  function openPaymentModal(commande: ClientCommandeItem) {
    const restant = Math.max(0, commande.montantTotal - commande.montantPaye);
    const defaultAcompte = Math.round(
      (commande.montantTotal * parametres.tauxAcompteDefaut) / 100,
    );
    const suggested =
      commande.montantPaye === 0 ? Math.min(restant, defaultAcompte) : restant;
    setPayCommande(commande);
    setPayMontant(String(suggested));
    setPayType(
      commande.montantPaye === 0 && suggested < restant
        ? "ACOMPTE"
        : commande.montantPaye === 0
          ? "TOTAL"
          : "SOLDE",
    );
    setPayRef(`TX-${Date.now().toString().slice(-6)}`);
  }

  async function handlePaySubmit(e: FormEvent) {
    e.preventDefault();
    if (!payCommande) return;
    setPaying(true);
    try {
      const res = await fetch("/api/paiements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          commandeId: payCommande.id,
          montant: Number(payMontant),
          methode: payMethode,
          typePaiement: payType,
          referenceTransaction: payRef,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Paiement refusé.");
      toast.success("Paiement enregistré", `Référence ${payRef}`);
      setPayCommande(null);
      router.refresh();
    } catch (err) {
      toast.error("Erreur", err instanceof Error ? err.message : "Veuillez réessayer.");
    } finally {
      setPaying(false);
    }
  }

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prenom,
          nom,
          telephone,
          entreprise,
          avatarUrl,
          ...(newPassword ? { currentPassword, newPassword } : {}),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Mise à jour impossible.");
      toast.success("Profil mis à jour");
      setCurrentPassword("");
      setNewPassword("");
      router.refresh();
    } catch (err) {
      toast.error("Erreur", err instanceof Error ? err.message : "Veuillez réessayer.");
    } finally {
      setSavingProfile(false);
    }
  }

  return (
    <div className="space-y-6">
      {deniedChat && (
        <div className="rounded-2xl border border-corail/45 bg-corail/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-corail shrink-0 mt-0.5" />
            <p className="text-sm text-fg">
              Le chat interne est réservé exclusivement à l&apos;équipe. Pour échanger
              avec nous, utilisez nos canaux de contact direct :
            </p>
          </div>
          <ContactActions parametres={parametres} reference="Mon compte" />
        </div>
      )}

      {/* Onglets */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab("devis")}
            className={cn(
              "inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold border transition-colors cursor-pointer",
              tab === "devis"
                ? "bg-ambre text-blanc border-ambre"
                : "bg-surface text-fg-muted border-border hover:border-ambre hover:text-fg",
            )}
          >
            <FileText className="h-4 w-4" />
            Mes devis ({initialDevis.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("commandes")}
            className={cn(
              "inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold border transition-colors cursor-pointer",
              tab === "commandes"
                ? "bg-ambre text-blanc border-ambre"
                : "bg-surface text-fg-muted border-border hover:border-ambre hover:text-fg",
            )}
          >
            <ClipboardList className="h-4 w-4" />
            Mes commandes ({initialCommandes.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("profil")}
            className={cn(
              "inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold border transition-colors cursor-pointer",
              tab === "profil"
                ? "bg-ambre text-blanc border-ambre"
                : "bg-surface text-fg-muted border-border hover:border-ambre hover:text-fg",
            )}
          >
            <UserCircle2 className="h-4 w-4" />
            Mon profil
          </button>
        </div>

        <Link href="/devis">
          <Button variant="primary" size="sm">
            <Plus className="h-4 w-4" />
            Nouveau devis
          </Button>
        </Link>
      </div>

      {/* Liste Devis */}
      {tab === "devis" && (
        <div className="space-y-4">
          {initialDevis.length === 0 ? (
            <Card className="py-12 text-center space-y-3">
              <FileText className="h-8 w-8 text-fg-muted mx-auto" />
              <p className="font-semibold text-fg">Aucun devis pour le moment</p>
              <Link href="/devis">
                <Button variant="primary" size="sm">Créer ma première estimation</Button>
              </Link>
            </Card>
          ) : (
            initialDevis.map((d) => (
              <Card key={d.id} className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-fg">{d.reference}</span>
                      <Badge tone={STATUT_DEVIS_TONE[d.statut]}>
                        {STATUT_DEVIS_LABELS[d.statut]}
                      </Badge>
                      {d.commande && (
                        <Badge tone="emerald">Commande {d.commande.reference}</Badge>
                      )}
                    </div>
                    <p className="text-sm text-fg-muted">
                      {d.typeEvenement} · {d.nombreInvites} plats ·{" "}
                      {formatDateFr(d.dateEvenement)} à {d.heureLivraison}
                    </p>
                    {d.modeCreation === "SUR_MESURE_IA" && d.resumeIA && (
                      <p className="mt-1.5 text-xs text-fg bg-ambre/10 border border-ambre/30 rounded-xl px-3 py-2 whitespace-pre-line">
                        {d.resumeIA}
                      </p>
                    )}
                    {d.modeCreation === "SUR_MESURE_IA" &&
                      (d.fruitsDemandes?.length ?? 0) > 0 && (
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          <span className="text-[11px] font-bold text-emeraude">Fruits :</span>
                          {(d.fruitsDemandes ?? []).map((fruit) => (
                            <Badge key={fruit} tone="emerald">{fruit}</Badge>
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

                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-border">
                  <ContactActions
                    parametres={parametres}
                    reference={d.reference}
                    labelPrefix="mon devis"
                  />

                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedDevis(d)}
                    >
                      Détails
                    </Button>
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
                            client: user,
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
                                        nom: `Menu sur mesure (${(d.elementsDemandes ?? []).join(", ")}${(d.fruitsDemandes ?? []).length > 0 ? ` — Fruits : ${(d.fruitsDemandes ?? []).join(", ")}` : ""})`,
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
                    {d.statut === "ENVOYE" && !d.commande && (
                      <Button
                        variant="emerald"
                        size="sm"
                        loading={acceptingId === d.id}
                        onClick={() => handleAcceptDevis(d)}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Accepter & commander
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            ))
          )}
        </div>
      )}

      {/* Liste Commandes */}
      {tab === "commandes" && (
        <div className="space-y-4">
          {initialCommandes.length === 0 ? (
            <Card className="py-12 text-center space-y-2">
              <ClipboardList className="h-8 w-8 text-fg-muted mx-auto" />
              <p className="font-semibold text-fg">Aucune commande confirmée</p>
              <p className="text-sm text-fg-muted">
                Acceptez un devis envoyé par l&apos;équipe pour créer votre commande.
              </p>
            </Card>
          ) : (
            initialCommandes.map((c) => {
              const restant = Math.max(0, c.montantTotal - c.montantPaye);
              return (
                <Card key={c.id} className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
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
                        {c.devis.typeEvenement} · {c.devis.nombreInvites} invités ·{" "}
                        {formatDateFr(c.devis.dateEvenement)} à {c.devis.heureLivraison}
                      </p>
                    </div>

                    <div className="grid grid-cols-3 gap-4 text-right text-xs">
                      <div>
                        <p className="text-fg-muted">Total</p>
                        <p className="font-bold text-fg">
                          {formatMoney(c.montantTotal, parametres.devisePrincipale)}
                        </p>
                      </div>
                      <div>
                        <p className="text-fg-muted">Payé</p>
                        <p className="font-bold text-emeraude">
                          {formatMoney(c.montantPaye, parametres.devisePrincipale)}
                        </p>
                      </div>
                      <div>
                        <p className="text-fg-muted">Restant</p>
                        <p className={cn("font-bold", restant > 0 ? "text-corail" : "text-emeraude")}>
                          {formatMoney(restant, parametres.devisePrincipale)}
                        </p>
                      </div>
                    </div>
                  </div>

                  <LocationMapCard
                    lieu={c.devis.lieuEvenement}
                    adresseNormalisee={c.devis.adresseNormalisee}
                    latitude={c.devis.latitude}
                    longitude={c.devis.longitude}
                    heightClass="h-40"
                    compact
                  />

                  {c.paiements.length > 0 && (
                    <div className="rounded-xl border border-border bg-surface p-3 space-y-1.5">
                      <p className="text-xs font-bold uppercase tracking-wider text-fg-muted">
                        Historique des paiements
                      </p>
                      {c.paiements.map((p) => (
                        <div
                          key={p.id}
                          className="flex flex-wrap justify-between gap-2 text-xs"
                        >
                          <span className="text-fg-muted">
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

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-border">
                    <ContactActions
                      parametres={parametres}
                      reference={c.reference}
                      labelPrefix="ma commande"
                    />
                    <div className="flex flex-wrap gap-2">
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
                              lieuEvenement: c.devis.adresseNormalisee || c.devis.lieuEvenement,
                              nombreInvites: c.devis.nombreInvites,
                              client: user,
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
                                          nom: `Menu sur mesure (${(c.devis.elementsDemandes ?? []).join(", ")}${(c.devis.fruitsDemandes ?? []).length > 0 ? ` — Fruits : ${(c.devis.fruitsDemandes ?? []).join(", ")}` : ""})`,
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
                        <Button
                          variant="emerald"
                          size="sm"
                          onClick={() => openPaymentModal(c)}
                        >
                          <CreditCard className="h-3.5 w-3.5" />
                          Verser un paiement
                        </Button>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })
          )}
        </div>
      )}

      {/* Profil */}
      {tab === "profil" && (
        <Card className="max-w-xl">
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <h2 className="text-lg font-bold text-fg">Mes informations personnelles</h2>
            <ImageUploader
              label="Photo de profil / avatar (optionnel)"
              value={avatarUrl}
              onChange={setAvatarUrl}
              purpose="avatar"
            />
            <div className="grid sm:grid-cols-2 gap-4">
              <Input
                id="p-prenom"
                label="Prénom"
                value={prenom}
                onChange={(e) => setPrenom(e.target.value)}
                required
              />
              <Input
                id="p-nom"
                label="Nom"
                value={nom}
                onChange={(e) => setNom(e.target.value)}
                required
              />
            </div>
            <Input
              id="p-tel"
              label="Téléphone / WhatsApp"
              value={telephone}
              onChange={(e) => setTelephone(e.target.value)}
              required
            />
            <Input
              id="p-entreprise"
              label="Entreprise (optionnel)"
              value={entreprise}
              onChange={(e) => setEntreprise(e.target.value)}
            />
            <div className="pt-3 border-t border-border space-y-3">
              <p className="text-sm font-semibold text-fg">
                Changer de mot de passe (optionnel)
              </p>
              <Input
                id="p-cur"
                label="Mot de passe actuel"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />
              <Input
                id="p-new"
                label="Nouveau mot de passe"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>
            <Button type="submit" variant="primary" loading={savingProfile}>
              Enregistrer mes modifications
            </Button>
          </form>
        </Card>
      )}

      {/* Drawer détail devis */}
      <Drawer
        open={Boolean(selectedDevis)}
        onClose={() => setSelectedDevis(null)}
        title={selectedDevis?.reference ?? ""}
        subtitle={selectedDevis ? `${selectedDevis.typeEvenement} · ${selectedDevis.lieuEvenement}` : undefined}
      >
        {selectedDevis && (
          <div className="space-y-5 text-sm">
            <div className="flex items-center justify-between">
              <Badge tone={STATUT_DEVIS_TONE[selectedDevis.statut]}>
                {STATUT_DEVIS_LABELS[selectedDevis.statut]}
              </Badge>
              <span className="text-fg-muted">
                {formatDateFr(selectedDevis.dateEvenement)} à {selectedDevis.heureLivraison}
              </span>
            </div>

            <div className="space-y-2">
              <h3 className="font-bold text-fg">Plats</h3>
              {selectedDevis.lignes.length > 0 ? (
                selectedDevis.lignes.map((l) => (
                  <div
                    key={l.id}
                    className="flex justify-between rounded-xl border border-border bg-surface px-3 py-2"
                  >
                    <span>
                      {l.quantite}× {l.plat.nom}
                    </span>
                    <span className="font-semibold">
                      {formatMoney(l.sousTotal, parametres.devisePrincipale)}
                    </span>
                  </div>
                ))
              ) : (
                <div className="space-y-2 rounded-xl border border-border bg-surface p-3">
                  {(selectedDevis.elementsDemandes?.length ?? 0) > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {(selectedDevis.elementsDemandes ?? []).map((el) => (
                        <Badge key={el} tone="neutral">{el}</Badge>
                      ))}
                    </div>
                  )}
                  {(selectedDevis.fruitsDemandes?.length ?? 0) > 0 && (
                    <div className="space-y-1 pt-1 border-t border-border">
                      <p className="text-[11px] font-bold uppercase text-emeraude">Fruits</p>
                      <div className="flex flex-wrap gap-1.5">
                        {(selectedDevis.fruitsDemandes ?? []).map((fruit) => (
                          <Badge key={fruit} tone="emerald">{fruit}</Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {selectedDevis.options.length > 0 && (
              <div className="space-y-2">
                <h3 className="font-bold text-fg">Services</h3>
                {selectedDevis.options.map((o) => (
                  <div
                    key={o.id}
                    className="flex justify-between rounded-xl border border-border bg-surface px-3 py-2"
                  >
                    <span>
                      {o.quantite}× {o.option.nom}
                    </span>
                    <span className="font-semibold">
                      {formatMoney(o.sousTotal, parametres.devisePrincipale)}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="border-t border-border pt-3 space-y-1.5">
              <div className="flex justify-between text-fg-muted">
                <span>Total HT</span>
                <span>{formatMoney(selectedDevis.totalHT, parametres.devisePrincipale)}</span>
              </div>
              <div className="flex justify-between text-base font-bold">
                <span>Total TTC</span>
                <span className="text-ambre">
                  {formatMoney(selectedDevis.totalTTC, parametres.devisePrincipale)}
                </span>
              </div>
            </div>
          </div>
        )}
      </Drawer>

      {/* Modal Paiement */}
      <Modal
        open={Boolean(payCommande)}
        onClose={() => setPayCommande(null)}
        title={`Paiement — ${payCommande?.reference ?? ""}`}
        subtitle={
          payCommande
            ? `Solde restant : ${formatMoney(Math.max(0, payCommande.montantTotal - payCommande.montantPaye), parametres.devisePrincipale)}`
            : undefined
        }
      >
        {payCommande && (
          <form onSubmit={handlePaySubmit} className="space-y-4">
            <Input
              id="pay-montant"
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
                id="pay-methode"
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
                id="pay-type"
                label="Type de paiement"
                value={payType}
                onChange={(e) => setPayType(e.target.value as TypePaiement)}
              >
                <option value="ACOMPTE">Acompte</option>
                <option value="SOLDE">Solde</option>
                <option value="TOTAL">Total</option>
              </Select>
            </div>
            <Input
              id="pay-ref"
              label="Référence de transaction"
              value={payRef}
              onChange={(e) => setPayRef(e.target.value)}
              required
            />
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setPayCommande(null)}>
                Annuler
              </Button>
              <Button type="submit" variant="emerald" loading={paying}>
                Valider le paiement
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
