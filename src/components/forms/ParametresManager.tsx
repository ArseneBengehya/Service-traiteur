"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarX,
  PencilLine,
  Plus,
  Save,
  Settings,
  Sparkles,
  Trash2,
  Users,
  UtensilsCrossed,
  Wrench,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Drawer } from "@/components/ui/Drawer";
import { Input, Select, Textarea } from "@/components/ui/Input";
import { ConfirmModal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import { DishImage } from "@/components/client/DishImage";
import { ImageUploader } from "@/components/forms/ImageUploader";
import { cn, formatDateFr, formatMoney } from "@/lib/format";
import {
  CATEGORIE_SERVICE_LABELS,
  TYPE_TARIFICATION_LABELS,
  type CategorieService,
  type TypeTarification,
} from "@/types";

type CategoryRow = {
  id: number;
  nom: string;
  description: string;
  ordreAffichage: number;
  estActive: boolean;
};

type PlatRow = {
  id: number;
  categoryId: number;
  nom: string;
  description: string;
  prixUnitaire: number;
  uniteMesure: string;
  minCommande: number;
  imageUrl: string;
  estDisponible: boolean;
  category: { nom: string };
  allergenes: Array<{ id: number; nom: string }>;
};

type ServiceRow = {
  id: number;
  nom: string;
  categorieService: CategorieService;
  typeTarification: TypeTarification;
  prix: number;
  description: string;
  estActif: boolean;
};

type MembreRow = {
  id: number;
  nom: string;
  prenom: string;
  email: string;
  telephone: string;
  posteGroupe: string | null;
  estActif: boolean;
};

type FormuleRow = {
  id: number;
  nom: string;
  prixParPlat: number;
  maxNourritures: number;
  description: string;
  elementsSuggere: string;
  estActive: boolean;
};

type RegleRow = {
  id: number;
  nom: string;
  prixMinPlat: number;
  motif: string;
  estActive: boolean;
};

export interface ParametresManagerProps {
  initialParametres: {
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
    updatedBy?: { nom: string; prenom: string; role: string } | null;
    updatedAt?: string | null;
  };
  initialCategories: CategoryRow[];
  initialAllergenes: Array<{ id: number; nom: string }>;
  initialPlats: PlatRow[];
  initialServices: ServiceRow[];
  initialDates: Array<{ id: number; date: string; motif: string }>;
  initialFormules?: FormuleRow[];
  initialRegles?: RegleRow[];
  initialMembres?: MembreRow[];
  showMembresTab?: boolean;
  initialTab?: "general" | "formules" | "categories" | "plats" | "services" | "dates" | "membres";
}

type TabKey = "general" | "formules" | "categories" | "plats" | "services" | "dates" | "membres";

export function ParametresManager({
  initialParametres,
  initialCategories,
  initialAllergenes,
  initialPlats,
  initialServices,
  initialDates,
  initialFormules = [],
  initialRegles = [],
  initialMembres = [],
  showMembresTab = true,
  initialTab = "general",
}: ParametresManagerProps) {
  const router = useRouter();
  const toast = useToast();
  const [tab, setTab] = useState<TabKey>(initialTab);
  const [saving, setSaving] = useState(false);

  // Général
  const [gen, setGen] = useState({
    nomGroupe: initialParametres.nomGroupe,
    slogan: initialParametres.slogan,
    telephoneContact: initialParametres.telephoneContact,
    numeroWhatsapp: initialParametres.numeroWhatsapp,
    emailContact: initialParametres.emailContact,
    adresseBase: initialParametres.adresseBase,
    devisePrincipale: initialParametres.devisePrincipale,
    tauxAcompteDefaut: String(initialParametres.tauxAcompteDefaut),
    tauxTaxe: String(initialParametres.tauxTaxe),
    conditionsGenerales: initialParametres.conditionsGenerales,
  });

  // Création Catégorie
  const [catNom, setCatNom] = useState("");
  const [catDesc, setCatDesc] = useState("");
  const [catOrdre, setCatOrdre] = useState(String(initialCategories.length + 1));

  // Édition Catégorie
  const [editCat, setEditCat] = useState<CategoryRow | null>(null);
  const [eCatNom, setECatNom] = useState("");
  const [eCatDesc, setECatDesc] = useState("");
  const [eCatOrdre, setECatOrdre] = useState("1");
  const [eCatActive, setECatActive] = useState(true);

  // Allergènes
  const [newAllergeneNom, setNewAllergeneNom] = useState("");

  // Création Plat
  const [platCatId, setPlatCatId] = useState(String(initialCategories[0]?.id ?? ""));
  const [platNom, setPlatNom] = useState("");
  const [platDesc, setPlatDesc] = useState("");
  const [platPrix, setPlatPrix] = useState("");
  const [platUnite, setPlatUnite] = useState("par personne");
  const [platMin, setPlatMin] = useState("10");
  const [platImageUrl, setPlatImageUrl] = useState("");
  const [platAllergenes, setPlatAllergenes] = useState<number[]>([]);

  // Édition Plat
  const [editPlat, setEditPlat] = useState<PlatRow | null>(null);
  const [ePlatCatId, setEPlatCatId] = useState("");
  const [ePlatNom, setEPlatNom] = useState("");
  const [ePlatDesc, setEPlatDesc] = useState("");
  const [ePlatPrix, setEPlatPrix] = useState("");
  const [ePlatUnite, setEPlatUnite] = useState("");
  const [ePlatMin, setEPlatMin] = useState("1");
  const [ePlatImageUrl, setEPlatImageUrl] = useState("");
  const [ePlatDispo, setEPlatDispo] = useState(true);
  const [ePlatAllergenes, setEPlatAllergenes] = useState<number[]>([]);

  // Création Service
  const [srvNom, setSrvNom] = useState("");
  const [srvCat, setSrvCat] = useState<CategorieService>("PERSONNEL");
  const [srvTarif, setSrvTarif] = useState<TypeTarification>("FORFAIT");
  const [srvPrix, setSrvPrix] = useState("");
  const [srvDesc, setSrvDesc] = useState("");

  // Édition Service
  const [editSrv, setEditSrv] = useState<ServiceRow | null>(null);
  const [eSrvNom, setESrvNom] = useState("");
  const [eSrvCat, setESrvCat] = useState<CategorieService>("PERSONNEL");
  const [eSrvTarif, setESrvTarif] = useState<TypeTarification>("FORFAIT");
  const [eSrvPrix, setESrvPrix] = useState("");
  const [eSrvDesc, setESrvDesc] = useState("");
  const [eSrvActif, setESrvActif] = useState(true);

  // Création Formule de plat (IA)
  const [fNom, setFNom] = useState("");
  const [fPrix, setFPrix] = useState("");
  const [fMax, setFMax] = useState("4");
  const [fDesc, setFDesc] = useState("");
  const [fSugg, setFSugg] = useState("");

  // Édition Formule
  const [editFormule, setEditFormule] = useState<FormuleRow | null>(null);
  const [eFNom, setEFNom] = useState("");
  const [eFPrix, setEFPrix] = useState("");
  const [eFMax, setEFMax] = useState("4");
  const [eFDesc, setEFDesc] = useState("");
  const [eFSugg, setEFSugg] = useState("");
  const [eFActive, setEFActive] = useState(true);

  // Règle nourriture (prix min par plat)
  const [rNom, setRNom] = useState("");
  const [rMinPrix, setRMinPrix] = useState("");
  const [rMotif, setRMotif] = useState("");

  // Dates bloquées
  const [blkDate, setBlkDate] = useState("");
  const [blkMotif, setBlkMotif] = useState("");

  // Création Membre
  const [mPrenom, setMPrenom] = useState("");
  const [mNom, setMNom] = useState("");
  const [mEmail, setMEmail] = useState("");
  const [mTel, setMTel] = useState("");
  const [mPoste, setMPoste] = useState("");
  const [mPass, setMPass] = useState("");

  // Édition Membre
  const [editMembre, setEditMembre] = useState<MembreRow | null>(null);
  const [eMPrenom, setEMPrenom] = useState("");
  const [eMNom, setEMNom] = useState("");
  const [eMTel, setEMTel] = useState("");
  const [eMPoste, setEMPoste] = useState("");
  const [eMActif, setEMActif] = useState(true);
  const [eMPass, setEMPass] = useState("");

  // Confirmation suppression
  const [confirmAction, setConfirmAction] = useState<{
    title: string;
    description: string;
    run: () => Promise<void>;
  } | null>(null);

  async function apiCall(url: string, init?: RequestInit, okMessage?: string) {
    setSaving(true);
    try {
      const res = await fetch(url, {
        headers: { "Content-Type": "application/json" },
        ...init,
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Action impossible.");
      if (okMessage) toast.success(okMessage);
      router.refresh();
      return true;
    } catch (err) {
      toast.error("Erreur", err instanceof Error ? err.message : "Veuillez réessayer.");
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveGeneral(e: FormEvent) {
    e.preventDefault();
    await apiCall(
      "/api/parametres",
      {
        method: "PATCH",
        body: JSON.stringify({
          ...gen,
          tauxAcompteDefaut: Number(gen.tauxAcompteDefaut),
          tauxTaxe: Number(gen.tauxTaxe),
        }),
      },
      "Paramètres généraux mis à jour",
    );
  }

  async function handleAddCategory(e: FormEvent) {
    e.preventDefault();
    const ok = await apiCall(
      "/api/menus/categories",
      {
        method: "POST",
        body: JSON.stringify({
          nom: catNom,
          description: catDesc,
          ordreAffichage: Number(catOrdre) || 1,
          estActive: true,
        }),
      },
      "Catégorie ajoutée",
    );
    if (ok) {
      setCatNom("");
      setCatDesc("");
    }
  }

  function openEditCategory(c: CategoryRow) {
    setEditCat(c);
    setECatNom(c.nom);
    setECatDesc(c.description);
    setECatOrdre(String(c.ordreAffichage));
    setECatActive(c.estActive);
  }

  async function handleSaveCategory(e: FormEvent) {
    e.preventDefault();
    if (!editCat) return;
    const ok = await apiCall(
      `/api/menus/categories/${editCat.id}`,
      {
        method: "PATCH",
        body: JSON.stringify({
          nom: eCatNom,
          description: eCatDesc,
          ordreAffichage: Number(eCatOrdre) || 1,
          estActive: eCatActive,
        }),
      },
      "Catégorie mise à jour",
    );
    if (ok) setEditCat(null);
  }

  async function handleAddAllergene(e: FormEvent) {
    e.preventDefault();
    if (!newAllergeneNom.trim()) return;
    const ok = await apiCall(
      "/api/menus/allergenes",
      {
        method: "POST",
        body: JSON.stringify({ nom: newAllergeneNom.trim() }),
      },
      "Régime / allergène ajouté",
    );
    if (ok) setNewAllergeneNom("");
  }

  async function handleAddPlat(e: FormEvent) {
    e.preventDefault();
    const ok = await apiCall(
      "/api/menus",
      {
        method: "POST",
        body: JSON.stringify({
          categoryId: Number(platCatId),
          nom: platNom,
          description: platDesc,
          prixUnitaire: Number(platPrix),
          uniteMesure: platUnite,
          minCommande: Number(platMin) || 1,
          imageUrl: platImageUrl.trim() || "/images/plat-default.jpg",
          estDisponible: true,
          allergeneIds: platAllergenes,
        }),
      },
      "Plat ajouté au catalogue",
    );
    if (ok) {
      setPlatNom("");
      setPlatDesc("");
      setPlatPrix("");
      setPlatImageUrl("");
      setPlatAllergenes([]);
    }
  }

  function openEditPlat(p: PlatRow) {
    setEditPlat(p);
    setEPlatCatId(String(p.categoryId));
    setEPlatNom(p.nom);
    setEPlatDesc(p.description);
    setEPlatPrix(String(p.prixUnitaire));
    setEPlatUnite(p.uniteMesure);
    setEPlatMin(String(p.minCommande));
    setEPlatImageUrl(p.imageUrl);
    setEPlatDispo(p.estDisponible);
    setEPlatAllergenes(p.allergenes.map((a) => a.id));
  }

  async function handleSavePlat(e: FormEvent) {
    e.preventDefault();
    if (!editPlat) return;
    const ok = await apiCall(
      `/api/menus/${editPlat.id}`,
      {
        method: "PATCH",
        body: JSON.stringify({
          categoryId: Number(ePlatCatId),
          nom: ePlatNom,
          description: ePlatDesc,
          prixUnitaire: Number(ePlatPrix),
          uniteMesure: ePlatUnite,
          minCommande: Number(ePlatMin) || 1,
          imageUrl: ePlatImageUrl.trim() || "/images/plat-default.jpg",
          estDisponible: ePlatDispo,
          allergeneIds: ePlatAllergenes,
        }),
      },
      "Plat mis à jour",
    );
    if (ok) setEditPlat(null);
  }

  async function handleAddService(e: FormEvent) {
    e.preventDefault();
    const ok = await apiCall(
      "/api/services",
      {
        method: "POST",
        body: JSON.stringify({
          nom: srvNom,
          categorieService: srvCat,
          typeTarification: srvTarif,
          prix: Number(srvPrix),
          description: srvDesc,
          estActif: true,
        }),
      },
      "Service ajouté",
    );
    if (ok) {
      setSrvNom("");
      setSrvPrix("");
      setSrvDesc("");
    }
  }

  function openEditService(s: ServiceRow) {
    setEditSrv(s);
    setESrvNom(s.nom);
    setESrvCat(s.categorieService);
    setESrvTarif(s.typeTarification);
    setESrvPrix(String(s.prix));
    setESrvDesc(s.description);
    setESrvActif(s.estActif);
  }

  async function handleSaveService(e: FormEvent) {
    e.preventDefault();
    if (!editSrv) return;
    const ok = await apiCall(
      `/api/services/${editSrv.id}`,
      {
        method: "PATCH",
        body: JSON.stringify({
          nom: eSrvNom,
          categorieService: eSrvCat,
          typeTarification: eSrvTarif,
          prix: Number(eSrvPrix),
          description: eSrvDesc,
          estActif: eSrvActif,
        }),
      },
      "Service mis à jour",
    );
    if (ok) setEditSrv(null);
  }

  async function handleAddDate(e: FormEvent) {
    e.preventDefault();
    const ok = await apiCall(
      "/api/dates-bloquees",
      {
        method: "POST",
        body: JSON.stringify({ date: blkDate, motif: blkMotif }),
      },
      "Date bloquée ajoutée",
    );
    if (ok) {
      setBlkDate("");
      setBlkMotif("");
    }
  }

  async function handleAddMembre(e: FormEvent) {
    e.preventDefault();
    const ok = await apiCall(
      "/api/utilisateurs",
      {
        method: "POST",
        body: JSON.stringify({
          prenom: mPrenom,
          nom: mNom,
          email: mEmail,
          telephone: mTel,
          posteGroupe: mPoste,
          password: mPass,
          role: "MEMBRE",
          estActif: true,
        }),
      },
      "Membre ajouté à l'équipe",
    );
    if (ok) {
      setMPrenom("");
      setMNom("");
      setMEmail("");
      setMTel("");
      setMPoste("");
      setMPass("");
    }
  }

  function openEditMembre(m: MembreRow) {
    setEditMembre(m);
    setEMPrenom(m.prenom);
    setEMNom(m.nom);
    setEMTel(m.telephone);
    setEMPoste(m.posteGroupe ?? "");
    setEMActif(m.estActif);
    setEMPass("");
  }

  async function handleSaveMembre(e: FormEvent) {
    e.preventDefault();
    if (!editMembre) return;
    const ok = await apiCall(
      `/api/utilisateurs/${editMembre.id}`,
      {
        method: "PATCH",
        body: JSON.stringify({
          prenom: eMPrenom,
          nom: eMNom,
          telephone: eMTel,
          posteGroupe: eMPoste,
          estActif: eMActif,
          ...(eMPass ? { newPassword: eMPass } : {}),
        }),
      },
      "Membre mis à jour",
    );
    if (ok) setEditMembre(null);
  }

  async function handleAddFormule(e: FormEvent) {
    e.preventDefault();
    const ok = await apiCall(
      "/api/formules",
      {
        method: "POST",
        body: JSON.stringify({
          nom: fNom,
          prixParPlat: Number(fPrix),
          maxNourritures: Number(fMax),
          description: fDesc,
          elementsSuggere: fSugg,
          estActive: true,
        }),
      },
      "Formule de plat créée",
    );
    if (ok) {
      setFNom("");
      setFPrix("");
      setFMax("4");
      setFDesc("");
      setFSugg("");
    }
  }

  function openEditFormule(f: FormuleRow) {
    setEditFormule(f);
    setEFNom(f.nom);
    setEFPrix(String(f.prixParPlat));
    setEFMax(String(f.maxNourritures));
    setEFDesc(f.description);
    setEFSugg(f.elementsSuggere);
    setEFActive(f.estActive);
  }

  async function handleSaveFormule(e: FormEvent) {
    e.preventDefault();
    if (!editFormule) return;
    const ok = await apiCall(
      `/api/formules/${editFormule.id}`,
      {
        method: "PATCH",
        body: JSON.stringify({
          nom: eFNom,
          prixParPlat: Number(eFPrix),
          maxNourritures: Number(eFMax),
          description: eFDesc,
          elementsSuggere: eFSugg,
          estActive: eFActive,
        }),
      },
      "Formule mise à jour",
    );
    if (ok) setEditFormule(null);
  }

  async function handleAddRegle(e: FormEvent) {
    e.preventDefault();
    const ok = await apiCall(
      "/api/regles-nourritures",
      {
        method: "POST",
        body: JSON.stringify({
          nom: rNom,
          prixMinPlat: Number(rMinPrix),
          motif: rMotif,
          estActive: true,
        }),
      },
      "Règle ajoutée",
    );
    if (ok) {
      setRNom("");
      setRMinPrix("");
      setRMotif("");
    }
  }

  const tabs: Array<{ id: TabKey; label: string; icon: typeof Settings }> = [
    { id: "general", label: "Général & contacts", icon: Settings },
    { id: "formules", label: "Formules de plat", icon: Sparkles },
    { id: "categories", label: "Catégories", icon: UtensilsCrossed },
    { id: "plats", label: "Plats & tarifs", icon: UtensilsCrossed },
    { id: "services", label: "Services", icon: Wrench },
    { id: "dates", label: "Dates bloquées", icon: CalendarX },
  ];
  if (showMembresTab) {
    tabs.push({ id: "membres", label: "Membres", icon: Users });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer",
                tab === t.id
                  ? "bg-ambre text-blanc border-ambre"
                  : "bg-surface text-fg-muted border-border hover:border-ambre hover:text-fg",
              )}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Général & contacts */}
      {tab === "general" && (
        <Card className="space-y-4">
          {initialParametres.updatedAt && (
            <div className="text-xs text-fg-muted border-b border-border pb-3">
              Dernière mise à jour le {formatDateFr(initialParametres.updatedAt, true)}
              {initialParametres.updatedBy
                ? ` par ${initialParametres.updatedBy.prenom} ${initialParametres.updatedBy.nom} (${initialParametres.updatedBy.role})`
                : ""}
            </div>
          )}
          <form onSubmit={handleSaveGeneral} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Nom du groupe"
                value={gen.nomGroupe}
                onChange={(e) => setGen({ ...gen, nomGroupe: e.target.value })}
                required
              />
              <Input
                label="Slogan"
                value={gen.slogan}
                onChange={(e) => setGen({ ...gen, slogan: e.target.value })}
                required
              />
              <Input
                label="Téléphone appel direct (tel:)"
                value={gen.telephoneContact}
                onChange={(e) => setGen({ ...gen, telephoneContact: e.target.value })}
                required
              />
              <Input
                label="Numéro WhatsApp (wa.me/)"
                hint="Chiffres uniquement avec indicatif, ex: 2250700000010"
                value={gen.numeroWhatsapp}
                onChange={(e) => setGen({ ...gen, numeroWhatsapp: e.target.value })}
                required
              />
              <Input
                label="Email de contact"
                type="email"
                value={gen.emailContact}
                onChange={(e) => setGen({ ...gen, emailContact: e.target.value })}
                required
              />
              <Input
                label="Adresse de base"
                value={gen.adresseBase}
                onChange={(e) => setGen({ ...gen, adresseBase: e.target.value })}
                required
              />
              <Input
                label="Devise principale"
                value={gen.devisePrincipale}
                onChange={(e) => setGen({ ...gen, devisePrincipale: e.target.value })}
                required
              />
              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Acompte (%)"
                  type="number"
                  min={0}
                  max={100}
                  value={gen.tauxAcompteDefaut}
                  onChange={(e) => setGen({ ...gen, tauxAcompteDefaut: e.target.value })}
                  required
                />
                <Input
                  label="Taxe (%)"
                  type="number"
                  min={0}
                  max={100}
                  step="0.01"
                  value={gen.tauxTaxe}
                  onChange={(e) => setGen({ ...gen, tauxTaxe: e.target.value })}
                  required
                />
              </div>
            </div>
            <Textarea
              label="Conditions générales (affichées sur les PDF)"
              value={gen.conditionsGenerales}
              onChange={(e) => setGen({ ...gen, conditionsGenerales: e.target.value })}
              rows={4}
              required
            />
            <Button type="submit" variant="primary" loading={saving}>
              <Save className="h-4 w-4" />
              Enregistrer les paramètres
            </Button>
          </form>
        </Card>
      )}

      {/* Formules de plat & règles IA Gemini */}
      {tab === "formules" && (
        <div className="space-y-6">
          <Card className="space-y-4">
            <div>
              <h3 className="font-bold text-fg flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-ambre" />
                Formules de plat (utilisées par l&apos;IA Gemini)
              </h3>
              <p className="text-xs text-fg-muted mt-1">
                Définissez pour chaque prix par plat combien de nourritures différentes sont autorisées (ex: plat de 3 {gen.devisePrincipale} = 4 nourritures maximum).
              </p>
            </div>
            <form onSubmit={handleAddFormule} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <Input label="Nom de la formule" placeholder="Ex: Formule Essentielle 3$" value={fNom} onChange={(e) => setFNom(e.target.value)} required />
                <Input label={`Prix par plat (${gen.devisePrincipale})`} type="number" min={0.01} step="0.01" value={fPrix} onChange={(e) => setFPrix(e.target.value)} required />
                <Input label="Nourritures différentes max" type="number" min={1} max={50} value={fMax} onChange={(e) => setFMax(e.target.value)} required />
                <Input label="Description" placeholder="Ce que comprend ce plat" value={fDesc} onChange={(e) => setFDesc(e.target.value)} />
                <Input label="Exemples suggérés" placeholder="riz, banane, frites, haricot..." value={fSugg} onChange={(e) => setFSugg(e.target.value)} />
              </div>
              <Button type="submit" variant="primary" loading={saving}>
                <Plus className="h-4 w-4" />
                Ajouter la formule
              </Button>
            </form>
          </Card>

          <div className="space-y-2.5">
            {initialFormules.length === 0 ? (
              <Card className="py-8 text-center text-sm text-fg-muted">
                Aucune formule configurée. Ajoutez par exemple : 3 {gen.devisePrincipale} → 4 nourritures max.
              </Card>
            ) : (
              initialFormules.map((f) => (
                <Card key={f.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-bold text-sm text-fg">{f.nom}</p>
                      <Badge tone="amber">{formatMoney(f.prixParPlat, gen.devisePrincipale)} / plat</Badge>
                      <Badge tone="emerald">Max {f.maxNourritures} nourritures</Badge>
                    </div>
                    {f.description && <p className="text-xs text-fg-muted">{f.description}</p>}
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" onClick={() => openEditFormule(f)}>
                      <PencilLine className="h-3.5 w-3.5" />
                      Modifier
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        void apiCall(
                          `/api/formules/${f.id}`,
                          { method: "PATCH", body: JSON.stringify({ estActive: !f.estActive }) },
                          "Formule mise à jour",
                        )
                      }
                    >
                      <Badge tone={f.estActive ? "emerald" : "coral"}>
                        {f.estActive ? "Active" : "Inactive"}
                      </Badge>
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-corail"
                      onClick={() =>
                        setConfirmAction({
                          title: `Supprimer « ${f.nom} » ?`,
                          description: "Cette formule ne sera plus proposée aux clients.",
                          run: async () => {
                            await apiCall(`/api/formules/${f.id}`, { method: "DELETE" }, "Formule supprimée");
                          },
                        })
                      }
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </Card>
              ))
            )}
          </div>

          {/* Règle métier : toutes les nourritures sont permises */}
          <Card className="border-emeraude/40 bg-emeraude/5 space-y-1.5">
            <h3 className="font-bold text-sm text-emeraude">
              Toutes les nourritures sont permises sur chaque formule
            </h3>
            <p className="text-xs text-fg-muted">
              Aucune nourriture n&apos;est bloquée selon son prix. Le client peut choisir librement les nourritures qu&apos;il souhaite, mais le système empêche strictement de dépasser le nombre maximum de nourritures différentes défini ci-dessus pour chaque formule. Les fruits sont saisis dans une section dédiée.
            </p>
          </Card>
        </div>
      )}

      {/* Catégories */}
      {tab === "categories" && (
        <div className="space-y-6">
          <Card>
            <form onSubmit={handleAddCategory} className="grid gap-3 sm:grid-cols-[1fr_1.5fr_90px_auto] items-end">
              <Input label="Nom" value={catNom} onChange={(e) => setCatNom(e.target.value)} required />
              <Input label="Description" value={catDesc} onChange={(e) => setCatDesc(e.target.value)} />
              <Input label="Ordre" type="number" min={0} value={catOrdre} onChange={(e) => setCatOrdre(e.target.value)} />
              <Button type="submit" variant="primary" loading={saving}>
                <Plus className="h-4 w-4" />
                Ajouter
              </Button>
            </form>
          </Card>

          <div className="space-y-2.5">
            {initialCategories.map((c) => (
              <Card key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
                <div>
                  <p className="font-semibold text-sm text-fg">
                    #{c.ordreAffichage} · {c.nom}
                  </p>
                  <p className="text-xs text-fg-muted">{c.description}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openEditCategory(c)}
                  >
                    <PencilLine className="h-3.5 w-3.5" />
                    Modifier
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      void apiCall(
                        `/api/menus/categories/${c.id}`,
                        { method: "PATCH", body: JSON.stringify({ estActive: !c.estActive }) },
                        "Statut mis à jour",
                      )
                    }
                  >
                    <Badge tone={c.estActive ? "emerald" : "coral"}>
                      {c.estActive ? "Active" : "Inactive"}
                    </Badge>
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-corail"
                    onClick={() =>
                      setConfirmAction({
                        title: `Supprimer « ${c.nom} » ?`,
                        description: "Impossible si des plats sont rattachés à cette catégorie.",
                        run: async () => {
                          await apiCall(`/api/menus/categories/${c.id}`, { method: "DELETE" }, "Catégorie supprimée");
                        },
                      })
                    }
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Plats & allergènes */}
      {tab === "plats" && (
        <div className="space-y-6">
          <Card>
            <form onSubmit={handleAddPlat} className="space-y-4">
              <h3 className="font-bold text-fg">Ajouter un plat</h3>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <Select label="Catégorie" value={platCatId} onChange={(e) => setPlatCatId(e.target.value)} required>
                  {initialCategories.map((c) => (
                    <option key={c.id} value={c.id}>{c.nom}</option>
                  ))}
                </Select>
                <Input label="Nom du plat" value={platNom} onChange={(e) => setPlatNom(e.target.value)} required />
                <Input label={`Prix (${gen.devisePrincipale})`} type="number" min={0.01} step="0.01" value={platPrix} onChange={(e) => setPlatPrix(e.target.value)} required />
                <Input label="Unité" value={platUnite} onChange={(e) => setPlatUnite(e.target.value)} required />
                <Input label="Min. commande" type="number" min={1} value={platMin} onChange={(e) => setPlatMin(e.target.value)} required />
                <Input label="Description" value={platDesc} onChange={(e) => setPlatDesc(e.target.value)} required />
              </div>

              <ImageUploader
                label="Photo du plat (optionnel)"
                value={platImageUrl}
                onChange={setPlatImageUrl}
                purpose="plat"
              />

              <div className="flex flex-wrap gap-2 items-center">
                <span className="text-xs text-fg-muted">Régimes / allergènes :</span>
                {initialAllergenes.map((a) => {
                  const checked = platAllergenes.includes(a.id);
                  return (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() =>
                        setPlatAllergenes((prev) =>
                          checked ? prev.filter((id) => id !== a.id) : [...prev, a.id],
                        )
                      }
                      className={cn(
                        "rounded-full px-3 py-1 text-xs font-semibold border cursor-pointer",
                        checked
                          ? "bg-emeraude/15 text-emeraude border-emeraude/40"
                          : "bg-bg text-fg-muted border-border",
                      )}
                    >
                      {a.nom}
                    </button>
                  );
                })}
              </div>
              <Button type="submit" variant="primary" loading={saving}>
                <Plus className="h-4 w-4" />
                Créer le plat
              </Button>
            </form>
          </Card>

          {/* Gestion rapide des régimes & allergènes */}
          <Card className="space-y-3">
            <h3 className="text-sm font-bold text-fg">Régimes & allergènes</h3>
            <form onSubmit={handleAddAllergene} className="flex flex-col sm:flex-row gap-2 max-w-md">
              <Input
                placeholder="Ex: Végan, Sans porc, Épicé..."
                value={newAllergeneNom}
                onChange={(e) => setNewAllergeneNom(e.target.value)}
                required
              />
              <Button type="submit" variant="outline" loading={saving}>
                <Plus className="h-4 w-4" />
                Ajouter
              </Button>
            </form>
            <div className="flex flex-wrap gap-2">
              {initialAllergenes.map((a) => (
                <span
                  key={a.id}
                  className="inline-flex items-center gap-1.5 rounded-full border border-emeraude/35 bg-emeraude/15 px-3 py-1 text-xs font-semibold text-emeraude"
                >
                  {a.nom}
                  <button
                    type="button"
                    aria-label={`Supprimer ${a.nom}`}
                    onClick={() =>
                      setConfirmAction({
                        title: `Supprimer « ${a.nom} » ?`,
                        description: "Ce label sera retiré des plats associés.",
                        run: async () => {
                          await apiCall(`/api/menus/allergenes/${a.id}`, { method: "DELETE" }, "Label supprimé");
                        },
                      })
                    }
                    className="hover:text-corail cursor-pointer"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </Card>

          <div className="space-y-2.5">
            {initialPlats.map((p) => (
              <Card key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="flex items-center gap-3 min-w-0">
                  <DishImage
                    src={p.imageUrl}
                    alt={p.nom}
                    className="h-14 w-20 rounded-xl border border-border shrink-0"
                    iconSize="sm"
                  />
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-fg truncate">
                      {p.nom} <span className="text-xs text-fg-muted">({p.category.nom})</span>
                    </p>
                    <p className="text-xs text-fg-muted">
                      {formatMoney(p.prixUnitaire, gen.devisePrincipale)} · {p.uniteMesure} · min {p.minCommande}
                    </p>
                    {p.allergenes.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-1">
                        {p.allergenes.map((a) => (
                          <Badge key={a.id} tone="emerald">
                            {a.nom}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openEditPlat(p)}
                  >
                    <PencilLine className="h-3.5 w-3.5" />
                    Modifier
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      void apiCall(
                        `/api/menus/${p.id}`,
                        { method: "PATCH", body: JSON.stringify({ estDisponible: !p.estDisponible }) },
                        "Disponibilité mise à jour",
                      )
                    }
                  >
                    <Badge tone={p.estDisponible ? "emerald" : "coral"}>
                      {p.estDisponible ? "Disponible" : "Indisponible"}
                    </Badge>
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-corail"
                    onClick={() =>
                      setConfirmAction({
                        title: `Supprimer « ${p.nom} » ?`,
                        description: "Les plats déjà présents dans des devis ne peuvent pas être supprimés.",
                        run: async () => {
                          await apiCall(`/api/menus/${p.id}`, { method: "DELETE" }, "Plat supprimé");
                        },
                      })
                    }
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Services */}
      {tab === "services" && (
        <div className="space-y-6">
          <Card>
            <form onSubmit={handleAddService} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 items-end">
              <Input label="Nom du service" value={srvNom} onChange={(e) => setSrvNom(e.target.value)} required />
              <Select label="Catégorie" value={srvCat} onChange={(e) => setSrvCat(e.target.value as CategorieService)}>
                {Object.entries(CATEGORIE_SERVICE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </Select>
              <Select label="Tarification" value={srvTarif} onChange={(e) => setSrvTarif(e.target.value as TypeTarification)}>
                {Object.entries(TYPE_TARIFICATION_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </Select>
              <Input label={`Prix (${gen.devisePrincipale})`} type="number" min={0} step="0.01" value={srvPrix} onChange={(e) => setSrvPrix(e.target.value)} required />
              <Input label="Description" value={srvDesc} onChange={(e) => setSrvDesc(e.target.value)} required />
              <Button type="submit" variant="primary" loading={saving}>
                <Plus className="h-4 w-4" />
                Ajouter
              </Button>
            </form>
          </Card>

          <div className="space-y-2.5">
            {initialServices.map((s) => (
              <Card key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
                <div>
                  <p className="font-semibold text-sm text-fg">{s.nom}</p>
                  <p className="text-xs text-fg-muted">
                    {CATEGORIE_SERVICE_LABELS[s.categorieService]} · {TYPE_TARIFICATION_LABELS[s.typeTarification]} ·{" "}
                    {formatMoney(s.prix, gen.devisePrincipale)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openEditService(s)}
                  >
                    <PencilLine className="h-3.5 w-3.5" />
                    Modifier
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      void apiCall(
                        `/api/services/${s.id}`,
                        { method: "PATCH", body: JSON.stringify({ estActif: !s.estActif }) },
                        "Service mis à jour",
                      )
                    }
                  >
                    <Badge tone={s.estActif ? "emerald" : "coral"}>
                      {s.estActif ? "Actif" : "Inactif"}
                    </Badge>
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-corail"
                    onClick={() =>
                      setConfirmAction({
                        title: `Supprimer « ${s.nom} » ?`,
                        description: "Les services liés à un devis ne peuvent pas être supprimés.",
                        run: async () => {
                          await apiCall(`/api/services/${s.id}`, { method: "DELETE" }, "Service supprimé");
                        },
                      })
                    }
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Dates bloquées */}
      {tab === "dates" && (
        <div className="space-y-6">
          <Card>
            <form onSubmit={handleAddDate} className="grid gap-3 sm:grid-cols-[200px_1fr_auto] items-end">
              <Input label="Date à bloquer" type="date" value={blkDate} onChange={(e) => setBlkDate(e.target.value)} required />
              <Input label="Motif" placeholder="Ex: Congés annuels, événement complet" value={blkMotif} onChange={(e) => setBlkMotif(e.target.value)} required />
              <Button type="submit" variant="danger" loading={saving}>
                <CalendarX className="h-4 w-4" />
                Bloquer
              </Button>
            </form>
          </Card>

          <div className="space-y-2.5">
            {initialDates.length === 0 ? (
              <Card className="py-8 text-center text-sm text-fg-muted">
                Aucune date bloquée actuellement.
              </Card>
            ) : (
              initialDates.map((d) => (
                <Card key={d.id} className="flex items-center justify-between gap-3 py-3.5">
                  <div className="flex items-center gap-3">
                    <Badge tone="coral">{formatDateFr(d.date)}</Badge>
                    <span className="text-sm text-fg">{d.motif}</span>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-emeraude"
                    onClick={() =>
                      void apiCall(`/api/dates-bloquees/${d.id}`, { method: "DELETE" }, "Date débloquée")
                    }
                  >
                    Débloquer
                  </Button>
                </Card>
              ))
            )}
          </div>
        </div>
      )}

      {/* Membres (pour ADMIN) */}
      {tab === "membres" && showMembresTab && (
        <div className="space-y-6">
          <Card>
            <form onSubmit={handleAddMembre} className="space-y-4">
              <h3 className="font-bold text-fg">Ajouter un membre (rôle MEMBRE)</h3>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <Input label="Prénom" value={mPrenom} onChange={(e) => setMPrenom(e.target.value)} required />
                <Input label="Nom" value={mNom} onChange={(e) => setMNom(e.target.value)} required />
                <Input label="Email" type="email" value={mEmail} onChange={(e) => setMEmail(e.target.value)} required />
                <Input label="Téléphone" value={mTel} onChange={(e) => setMTel(e.target.value)} required />
                <Input label="Poste dans le groupe" placeholder="Chef cuisine, Logistique..." value={mPoste} onChange={(e) => setMPoste(e.target.value)} />
                <Input label="Mot de passe initial" type="password" value={mPass} onChange={(e) => setMPass(e.target.value)} required />
              </div>
              <Button type="submit" variant="primary" loading={saving}>
                <Plus className="h-4 w-4" />
                Créer le membre
              </Button>
            </form>
          </Card>

          <div className="space-y-2.5">
            {initialMembres.map((m) => (
              <Card key={m.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
                <div>
                  <p className="font-semibold text-sm text-fg">
                    {m.prenom} {m.nom} <span className="text-xs text-fg-muted">· {m.posteGroupe || "Équipe"}</span>
                  </p>
                  <p className="text-xs text-fg-muted">{m.email} · {m.telephone}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openEditMembre(m)}
                  >
                    <PencilLine className="h-3.5 w-3.5" />
                    Modifier
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      void apiCall(
                        `/api/utilisateurs/${m.id}`,
                        { method: "PATCH", body: JSON.stringify({ estActif: !m.estActif }) },
                        "Compte membre mis à jour",
                      )
                    }
                  >
                    <Badge tone={m.estActif ? "emerald" : "coral"}>
                      {m.estActif ? "Actif" : "Suspendu"}
                    </Badge>
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Drawer Édition Formule */}
      <Drawer
        open={Boolean(editFormule)}
        onClose={() => setEditFormule(null)}
        title="Modifier la formule de plat"
        subtitle={editFormule?.nom}
      >
        <form onSubmit={handleSaveFormule} className="space-y-4">
          <Input label="Nom" value={eFNom} onChange={(e) => setEFNom(e.target.value)} required />
          <div className="grid gap-3 sm:grid-cols-2">
            <Input label={`Prix par plat (${gen.devisePrincipale})`} type="number" min={0.01} step="0.01" value={eFPrix} onChange={(e) => setEFPrix(e.target.value)} required />
            <Input label="Nourritures différentes max" type="number" min={1} max={50} value={eFMax} onChange={(e) => setEFMax(e.target.value)} required />
          </div>
          <Textarea label="Description" value={eFDesc} onChange={(e) => setEFDesc(e.target.value)} rows={3} />
          <Input label="Exemples suggérés" value={eFSugg} onChange={(e) => setEFSugg(e.target.value)} />
          <label className="flex items-center gap-2 text-sm text-fg cursor-pointer">
            <input
              type="checkbox"
              checked={eFActive}
              onChange={(e) => setEFActive(e.target.checked)}
              className="h-4 w-4 accent-ambre"
            />
            Formule active (visible dans le simulateur IA)
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setEditFormule(null)}>Annuler</Button>
            <Button type="submit" variant="primary" loading={saving}>
              <Save className="h-4 w-4" />
              Enregistrer
            </Button>
          </div>
        </form>
      </Drawer>

      {/* Drawer Édition Catégorie */}
      <Drawer
        open={Boolean(editCat)}
        onClose={() => setEditCat(null)}
        title="Modifier la catégorie"
        subtitle={editCat?.nom}
      >
        <form onSubmit={handleSaveCategory} className="space-y-4">
          <Input label="Nom" value={eCatNom} onChange={(e) => setECatNom(e.target.value)} required />
          <Textarea label="Description" value={eCatDesc} onChange={(e) => setECatDesc(e.target.value)} rows={3} />
          <Input label="Ordre d'affichage" type="number" min={0} value={eCatOrdre} onChange={(e) => setECatOrdre(e.target.value)} required />
          <label className="flex items-center gap-2 text-sm text-fg cursor-pointer">
            <input
              type="checkbox"
              checked={eCatActive}
              onChange={(e) => setECatActive(e.target.checked)}
              className="h-4 w-4 accent-ambre"
            />
            Catégorie active (visible dans le catalogue)
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setEditCat(null)}>Annuler</Button>
            <Button type="submit" variant="primary" loading={saving}>
              <Save className="h-4 w-4" />
              Enregistrer
            </Button>
          </div>
        </form>
      </Drawer>

      {/* Drawer Édition Plat */}
      <Drawer
        open={Boolean(editPlat)}
        onClose={() => setEditPlat(null)}
        title="Modifier le plat"
        subtitle={editPlat?.nom}
        size="lg"
      >
        <form onSubmit={handleSavePlat} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Select label="Catégorie" value={ePlatCatId} onChange={(e) => setEPlatCatId(e.target.value)} required>
              {initialCategories.map((c) => (
                <option key={c.id} value={c.id}>{c.nom}</option>
              ))}
            </Select>
            <Input label="Nom du plat" value={ePlatNom} onChange={(e) => setEPlatNom(e.target.value)} required />
            <Input label={`Prix unitaire (${gen.devisePrincipale})`} type="number" min={0.01} step="0.01" value={ePlatPrix} onChange={(e) => setEPlatPrix(e.target.value)} required />
            <Input label="Unité de mesure" value={ePlatUnite} onChange={(e) => setEPlatUnite(e.target.value)} required />
            <Input label="Commande minimum" type="number" min={1} value={ePlatMin} onChange={(e) => setEPlatMin(e.target.value)} required />
          </div>
          <Textarea label="Description" value={ePlatDesc} onChange={(e) => setEPlatDesc(e.target.value)} rows={3} required />
          <ImageUploader
            label="Photo du plat"
            value={ePlatImageUrl}
            onChange={setEPlatImageUrl}
            purpose="plat"
          />
          <div className="space-y-2">
            <p className="text-sm font-medium text-fg">Régimes & allergènes</p>
            <div className="flex flex-wrap gap-2">
              {initialAllergenes.map((a) => {
                const checked = ePlatAllergenes.includes(a.id);
                return (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() =>
                      setEPlatAllergenes((prev) =>
                        checked ? prev.filter((id) => id !== a.id) : [...prev, a.id],
                      )
                    }
                    className={cn(
                      "rounded-full px-3 py-1 text-xs font-semibold border cursor-pointer",
                      checked
                        ? "bg-emeraude/15 text-emeraude border-emeraude/40"
                        : "bg-bg text-fg-muted border-border",
                    )}
                  >
                    {a.nom}
                  </button>
                );
              })}
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm text-fg cursor-pointer">
            <input
              type="checkbox"
              checked={ePlatDispo}
              onChange={(e) => setEPlatDispo(e.target.checked)}
              className="h-4 w-4 accent-ambre"
            />
            Plat disponible à la commande
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setEditPlat(null)}>Annuler</Button>
            <Button type="submit" variant="primary" loading={saving}>
              <Save className="h-4 w-4" />
              Enregistrer
            </Button>
          </div>
        </form>
      </Drawer>

      {/* Drawer Édition Service */}
      <Drawer
        open={Boolean(editSrv)}
        onClose={() => setEditSrv(null)}
        title="Modifier le service"
        subtitle={editSrv?.nom}
      >
        <form onSubmit={handleSaveService} className="space-y-4">
          <Input label="Nom du service" value={eSrvNom} onChange={(e) => setESrvNom(e.target.value)} required />
          <div className="grid gap-3 sm:grid-cols-2">
            <Select label="Catégorie" value={eSrvCat} onChange={(e) => setESrvCat(e.target.value as CategorieService)}>
              {Object.entries(CATEGORIE_SERVICE_LABELS).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </Select>
            <Select label="Tarification" value={eSrvTarif} onChange={(e) => setESrvTarif(e.target.value as TypeTarification)}>
              {Object.entries(TYPE_TARIFICATION_LABELS).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </Select>
          </div>
          <Input label={`Prix (${gen.devisePrincipale})`} type="number" min={0} step="0.01" value={eSrvPrix} onChange={(e) => setESrvPrix(e.target.value)} required />
          <Textarea label="Description" value={eSrvDesc} onChange={(e) => setESrvDesc(e.target.value)} rows={3} required />
          <label className="flex items-center gap-2 text-sm text-fg cursor-pointer">
            <input
              type="checkbox"
              checked={eSrvActif}
              onChange={(e) => setESrvActif(e.target.checked)}
              className="h-4 w-4 accent-ambre"
            />
            Service actif
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setEditSrv(null)}>Annuler</Button>
            <Button type="submit" variant="primary" loading={saving}>
              <Save className="h-4 w-4" />
              Enregistrer
            </Button>
          </div>
        </form>
      </Drawer>

      {/* Drawer Édition Membre */}
      <Drawer
        open={Boolean(editMembre)}
        onClose={() => setEditMembre(null)}
        title="Modifier le membre"
        subtitle={editMembre?.email}
      >
        <form onSubmit={handleSaveMembre} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Input label="Prénom" value={eMPrenom} onChange={(e) => setEMPrenom(e.target.value)} required />
            <Input label="Nom" value={eMNom} onChange={(e) => setEMNom(e.target.value)} required />
          </div>
          <Input label="Téléphone" value={eMTel} onChange={(e) => setEMTel(e.target.value)} required />
          <Input label="Poste dans le groupe" value={eMPoste} onChange={(e) => setEMPoste(e.target.value)} placeholder="Chef cuisine, Logistique..." />
          <Input
            label="Nouveau mot de passe (optionnel)"
            type="password"
            minLength={8}
            value={eMPass}
            onChange={(e) => setEMPass(e.target.value)}
            hint="Laisser vide pour conserver le mot de passe actuel."
          />
          <label className="flex items-center gap-2 text-sm text-fg cursor-pointer">
            <input
              type="checkbox"
              checked={eMActif}
              onChange={(e) => setEMActif(e.target.checked)}
              className="h-4 w-4 accent-ambre"
            />
            Compte actif
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setEditMembre(null)}>Annuler</Button>
            <Button type="submit" variant="primary" loading={saving}>
              <Save className="h-4 w-4" />
              Enregistrer
            </Button>
          </div>
        </form>
      </Drawer>

      <ConfirmModal
        open={Boolean(confirmAction)}
        onClose={() => setConfirmAction(null)}
        onConfirm={async () => {
          if (!confirmAction) return;
          await confirmAction.run();
          setConfirmAction(null);
        }}
        title={confirmAction?.title ?? ""}
        description={confirmAction?.description ?? ""}
        confirmLabel="Supprimer"
        loading={saving}
      />
    </div>
  );
}
