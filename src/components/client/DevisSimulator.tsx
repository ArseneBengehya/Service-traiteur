"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Download,
  MapPin,
  Minus,
  Plus,
  Search,
  Sparkles,
  Users,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input, Select, Textarea } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { ContactActions } from "@/components/client/ContactActions";
import { LocationMapCard } from "@/components/client/LocationMapCard";
import { downloadDocumentPdf } from "@/components/pdf/pdfGenerator";
import { DEVIS_PRESELECTION_KEY, type MenuCategoryItem, type MenuPlatItem } from "@/components/client/MenusClient";
import { cn, formatDateFr, formatMoney } from "@/lib/format";
import {
  CATEGORIE_SERVICE_LABELS,
  TYPE_TARIFICATION_LABELS,
  type CategorieService,
  type PublicParametres,
  type SessionUser,
  type TypeTarification,
} from "@/types";

export interface DevisServiceItem {
  id: number;
  nom: string;
  categorieService: CategorieService;
  typeTarification: TypeTarification;
  prix: number;
  description: string;
}

export interface BlockedDateItem {
  id: number;
  date: string;
  motif: string;
}

export interface FormulePlatItem {
  id: number;
  nom: string;
  prixParPlat: number;
  maxNourritures: number;
  description: string;
  elementsSuggere: string;
}

export interface RegleNourritureItem {
  id: number;
  nom: string;
  prixMinPlat: number;
  motif: string;
}

interface AlerteIAItem {
  element: string;
  type: "LIMITE_DEPASSEE";
  prixActuel: number;
  prixRequis: number | null;
  formuleSuggereeId: number | null;
  formuleSuggereeNom: string | null;
  message: string;
}

const FRUIT_SUGGESTIONS = [
  "Mangue",
  "Ananas",
  "Pastèque",
  "Papaye",
  "Orange",
  "Pomme",
  "Melon",
  "Raisin",
  "Goyave",
  "Fruit de la passion",
  "Banane dessert",
  "Salade de fruits",
];

interface GeocodeCandidate {
  displayName: string;
  latitude: number;
  longitude: number;
}

interface DevisSimulatorProps {
  categories: MenuCategoryItem[];
  plats: MenuPlatItem[];
  services: DevisServiceItem[];
  blockedDates: BlockedDateItem[];
  formules: FormulePlatItem[];
  regles?: RegleNourritureItem[];
  parametres: PublicParametres;
  user: SessionUser | null;
}

const EVENT_TYPES = [
  "Mariage",
  "Anniversaire",
  "Séminaire",
  "Cocktail",
  "Baptême",
  "Deuil / Réception",
  "Autre événement",
];

const STEPS = [
  { id: 1, title: "Événement & Lieu" },
  { id: 2, title: "Menu / IA" },
  { id: 3, title: "Services" },
  { id: 4, title: "Validation" },
];

export function DevisSimulator({
  categories,
  plats,
  services,
  blockedDates,
  formules,
  parametres,
  user,
}: DevisSimulatorProps) {
  const toast = useToast();
  const searchParams = useSearchParams();

  const [modeCreation, setModeCreation] = useState<"SUR_MESURE_IA" | "CATALOGUE">(
    "SUR_MESURE_IA",
  );
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);

  // Devis créé
  const [createdDevis, setCreatedDevis] = useState<{
    id: number;
    reference: string;
    modeCreation: "CATALOGUE" | "SUR_MESURE_IA";
    totalHT: number;
    totalTTC: number;
    dateEvenement: string;
    heureLivraison: string;
    lieuEvenement: string;
    adresseNormalisee?: string | null;
    latitude?: number | null;
    longitude?: number | null;
    typeEvenement: string;
    nombreInvites: number;
    prixParPlat?: number | null;
    elementsDemandes?: string[];
    fruitsDemandes?: string[];
    resumeIA?: string | null;
    alertesIA?: string[];
    notesClient: string;
    client: { nom: string; prenom: string; email: string; telephone: string; entreprise?: string | null };
    lignes: Array<{ quantite: number; prixUnitaireApplique: number; sousTotal: number; plat: { nom: string; uniteMesure: string } }>;
    options: Array<{ quantite: number; prixApplique: number; sousTotal: number; option: { nom: string } }>;
  } | null>(null);

  // Étape 1 : Événement & Localisation carte
  const [typeEvenement, setTypeEvenement] = useState("Mariage");
  const [dateEvenement, setDateEvenement] = useState("");
  const [heureLivraison, setHeureLivraison] = useState("12:00");
  const [lieuEvenement, setLieuEvenement] = useState("");
  const [adresseNormalisee, setAdresseNormalisee] = useState<string | null>(null);
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [geoResults, setGeoResults] = useState<GeocodeCandidate[]>([]);
  const [geocoding, setGeocoding] = useState(false);
  const [nombreInvites, setNombreInvites] = useState(50);

  // Étape 2A : Mode IA Gemini + Formule
  const [selectedFormuleId, setSelectedFormuleId] = useState<number | null>(
    formules[0]?.id ?? null,
  );
  const [customPrixParPlat, setCustomPrixParPlat] = useState<string>(
    formules[0] ? String(formules[0].prixParPlat) : "5",
  );
  const [demandeTexteLibre, setDemandeTexteLibre] = useState("");
  const [elementsDemandes, setElementsDemandes] = useState<string[]>([]);
  const [newFoodChip, setNewFoodChip] = useState("");
  const [fruitsDemandes, setFruitsDemandes] = useState<string[]>([]);
  const [newFruitChip, setNewFruitChip] = useState("");
  const [analysing, setAnalysing] = useState(false);
  const [aiEngine, setAiEngine] = useState<"gemini" | "local" | null>(null);
  const [aiResume, setAiResume] = useState<string | null>(null);

  // Étape 2B : Mode Catalogue
  const [platSelections, setPlatSelections] = useState<Record<number, number>>({});

  // Étape 3 : Services
  const [serviceSelections, setServiceSelections] = useState<Record<number, number>>({});

  // Étape 4 : Coordonnées
  const [notesClient, setNotesClient] = useState("");
  const [clientNom, setClientNom] = useState(user?.nom ?? "");
  const [clientPrenom, setClientPrenom] = useState(user?.prenom ?? "");
  const [clientEmail, setClientEmail] = useState(user?.email ?? "");
  const [clientTelephone, setClientTelephone] = useState(user?.telephone ?? "");
  const [clientEntreprise, setClientEntreprise] = useState(user?.entreprise ?? "");
  const [clientPassword, setClientPassword] = useState("");

  // Si on arrive depuis /menus avec une pré-sélection, bascule sur l'onglet catalogue
  useEffect(() => {
    const platIdParam = searchParams.get("platId");
    const ids = new Set<number>();
    if (platIdParam) {
      const parsed = Number.parseInt(platIdParam, 10);
      if (Number.isInteger(parsed) && parsed > 0) ids.add(parsed);
    }
    try {
      const saved = window.localStorage.getItem(DEVIS_PRESELECTION_KEY);
      if (saved) {
        const parsed: number[] = JSON.parse(saved);
        parsed.forEach((id) => ids.add(id));
      }
    } catch {
      // ignore
    }
    if (ids.size > 0) {
      setModeCreation("CATALOGUE");
      setPlatSelections((prev) => {
        const next = { ...prev };
        ids.forEach((id) => {
          const plat = plats.find((p) => p.id === id);
          if (plat && !next[id]) {
            next[id] = Math.max(plat.minCommande, nombreInvites);
          }
        });
        return next;
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const blockedMap = useMemo(() => {
    const map = new Map<string, string>();
    blockedDates.forEach((b) => {
      map.set(b.date.slice(0, 10), b.motif);
    });
    return map;
  }, [blockedDates]);

  const blockedReason = dateEvenement ? blockedMap.get(dateEvenement) : undefined;

  const activeFormule = useMemo(
    () => formules.find((f) => f.id === selectedFormuleId) ?? null,
    [formules, selectedFormuleId],
  );

  const effectivePrixParPlat =
    activeFormule?.prixParPlat ?? Math.max(0, Number(customPrixParPlat) || 0);

  const maxNourrituresLimit = activeFormule?.maxNourritures ?? null;
  const isLimitReached =
    maxNourrituresLimit !== null && elementsDemandes.length >= maxNourrituresLimit;
  const isLimitExceeded =
    maxNourrituresLimit !== null && elementsDemandes.length > maxNourrituresLimit;

  // Toutes les nourritures sont permises : seule la limite maxNourritures est strictement vérifiée
  const liveAlertes = useMemo<AlerteIAItem[]>(() => {
    if (modeCreation !== "SUR_MESURE_IA" || !activeFormule) return [];
    if (elementsDemandes.length <= activeFormule.maxNourritures) return [];

    const sortedFormules = [...formules].sort((a, b) => a.prixParPlat - b.prixParPlat);
    const sug =
      sortedFormules.find(
        (f) =>
          f.prixParPlat >= activeFormule.prixParPlat &&
          f.maxNourritures >= elementsDemandes.length,
      ) ??
      sortedFormules.find((f) => f.maxNourritures >= elementsDemandes.length) ??
      null;

    const surplus = elementsDemandes.length - activeFormule.maxNourritures;
    return [
      {
        element: `${elementsDemandes.length} nourritures demandées`,
        type: "LIMITE_DEPASSEE",
        prixActuel: activeFormule.prixParPlat,
        prixRequis: sug?.prixParPlat ?? null,
        formuleSuggereeId: sug?.id ?? null,
        formuleSuggereeNom: sug?.nom ?? null,
        message: sug
          ? `Votre formule « ${activeFormule.nom} » (${formatMoney(activeFormule.prixParPlat, parametres.devisePrincipale)}) autorise au maximum ${activeFormule.maxNourritures} nourritures différentes, mais vous en avez ${elementsDemandes.length}. Retirez ${surplus} nourriture(s) ou passez à « ${sug.nom} » (${formatMoney(sug.prixParPlat, parametres.devisePrincipale)}, jusqu'à ${sug.maxNourritures} nourritures).`
          : `Votre formule « ${activeFormule.nom} » (${formatMoney(activeFormule.prixParPlat, parametres.devisePrincipale)}) autorise au maximum ${activeFormule.maxNourritures} nourritures différentes, mais vous en avez ${elementsDemandes.length}. Veuillez retirer ${surplus} nourriture(s) pour continuer.`,
      },
    ];
  }, [modeCreation, elementsDemandes, formules, activeFormule, parametres.devisePrincipale]);

  const nextUpgradeFormule = useMemo(() => {
    if (!activeFormule) return null;
    const sorted = [...formules].sort((a, b) => a.maxNourritures - b.maxNourritures);
    return sorted.find((f) => f.maxNourritures > activeFormule.maxNourritures) ?? null;
  }, [activeFormule, formules]);

  const displayedAlertes = liveAlertes;

  const totals = useMemo(() => {
    let subPlats = 0;
    const lignes =
      modeCreation === "CATALOGUE"
        ? Object.entries(platSelections)
            .filter(([, q]) => q > 0)
            .map(([idStr, quantite]) => {
              const plat = plats.find((p) => p.id === Number(idStr));
              if (!plat) return null;
              const sousTotal = plat.prixUnitaire * quantite;
              subPlats += sousTotal;
              return { plat, quantite, sousTotal };
            })
            .filter((x): x is NonNullable<typeof x> => Boolean(x))
        : [];

    if (modeCreation === "SUR_MESURE_IA") {
      subPlats = effectivePrixParPlat * nombreInvites;
    }

    let subServices = 0;
    const opts = Object.entries(serviceSelections)
      .filter(([, q]) => q > 0)
      .map(([idStr, rawQty]) => {
        const service = services.find((s) => s.id === Number(idStr));
        if (!service) return null;
        const quantite =
          service.typeTarification === "FORFAIT"
            ? 1
            : service.typeTarification === "PAR_INVITE"
              ? nombreInvites
              : rawQty;
        const sousTotal = service.prix * quantite;
        subServices += sousTotal;
        return { service, quantite, sousTotal };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));

    const totalHT = subPlats + subServices;
    const montantTaxe = Math.round((totalHT * parametres.tauxTaxe) / 100);
    const totalTTC = totalHT + montantTaxe;
    const acompte = Math.round((totalTTC * parametres.tauxAcompteDefaut) / 100);

    return { lignes, opts, subPlats, subServices, totalHT, montantTaxe, totalTTC, acompte };
  }, [
    modeCreation,
    effectivePrixParPlat,
    platSelections,
    serviceSelections,
    plats,
    services,
    nombreInvites,
    parametres,
  ]);

  async function handleGeocode() {
    if (lieuEvenement.trim().length < 2) {
      toast.error("Adresse trop courte", "Saisissez un quartier, une salle ou une ville.");
      return;
    }
    setGeocoding(true);
    try {
      const res = await fetch(
        `/api/geocode?q=${encodeURIComponent(lieuEvenement.trim())}`,
      );
      const json = await res.json();
      const results: GeocodeCandidate[] = json.results ?? [];
      setGeoResults(results);
      if (results.length === 0) {
        toast.info(
          "Lieu introuvable automatiquement",
          "Précisez le nom de la ville ou du quartier.",
        );
      } else {
        const first = results[0];
        setAdresseNormalisee(first.displayName);
        setLatitude(first.latitude);
        setLongitude(first.longitude);
        toast.success("Lieu repéré sur la carte", first.displayName);
      }
    } catch {
      toast.error("Erreur carte", "Impossible de localiser cette adresse.");
    } finally {
      setGeocoding(false);
    }
  }

  async function handleAnalyseIA() {
    if (demandeTexteLibre.trim().length < 3) {
      toast.error("Texte requis", "Écrivez les nourritures que vous souhaitez pour votre fête.");
      return;
    }
    setAnalysing(true);
    try {
      const res = await fetch("/api/devis/analyser", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          texte: demandeTexteLibre,
          formulePlatId: selectedFormuleId,
          prixParPlat: effectivePrixParPlat > 0 ? effectivePrixParPlat : null,
          nombreInvites,
          lieuEvenement: lieuEvenement.trim() || null,
          clientName: user ? `${user.prenom} ${user.nom}` : `${clientPrenom} ${clientNom}`.trim() || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Analyse impossible.");

      const analysis = json.analysis;
      setAiEngine(analysis.engine);
      const nextElements: string[] = analysis.elementsDemandes ?? [];
      const nextFruits: string[] = analysis.fruitsDemandes ?? [];
      setElementsDemandes(nextElements);
      setFruitsDemandes(nextFruits);
      setAiResume(analysis.resumeAdmin ?? null);

      if (analysis.typeEvenement) setTypeEvenement(analysis.typeEvenement);
      if (analysis.nombreInvites && analysis.nombreInvites > 0) {
        setNombreInvites(analysis.nombreInvites);
      }
      if (!selectedFormuleId && analysis.formuleRetenueId) {
        setSelectedFormuleId(analysis.formuleRetenueId);
      }
      if (analysis.lieuDetecte && !lieuEvenement.trim()) {
        setLieuEvenement(analysis.lieuDetecte);
      }
      if (analysis.localisation && latitude === null) {
        setAdresseNormalisee(analysis.localisation.displayName);
        setLatitude(analysis.localisation.latitude);
        setLongitude(analysis.localisation.longitude);
      }

      const fruitInfo =
        nextFruits.length > 0 ? ` et ${nextFruits.length} fruit(s)` : "";
      if (analysis.compatible) {
        toast.success(
          analysis.engine === "gemini" ? "Analysé par Gemini IA" : "Demande analysée",
          `${nextElements.length} nourriture(s)${fruitInfo} détectée(s).`,
        );
      } else {
        toast.error(
          "Nombre maximum dépassé",
          "Retirez des nourritures ou passez à une formule supérieure.",
        );
      }
    } catch (err) {
      toast.error("Erreur IA", err instanceof Error ? err.message : "Veuillez réessayer.");
    } finally {
      setAnalysing(false);
    }
  }

  function handleAddFoodChip() {
    const clean = newFoodChip.trim();
    if (!clean) return;
    if (isLimitReached && maxNourrituresLimit !== null) {
      toast.error(
        "Limite atteinte",
        `Votre formule autorise au maximum ${maxNourrituresLimit} nourritures différentes.`,
      );
      return;
    }
    if (!elementsDemandes.some((e) => e.toLowerCase() === clean.toLowerCase())) {
      setElementsDemandes((prev) => [...prev, clean.charAt(0).toUpperCase() + clean.slice(1)]);
      setAiResume(null);
    }
    setNewFoodChip("");
  }

  function handleAddFruitChip() {
    const clean = newFruitChip.trim();
    if (!clean) return;
    if (!fruitsDemandes.some((f) => f.toLowerCase() === clean.toLowerCase())) {
      setFruitsDemandes((prev) => [...prev, clean.charAt(0).toUpperCase() + clean.slice(1)]);
      setAiResume(null);
    }
    setNewFruitChip("");
  }

  function toggleFruitSuggestion(fruit: string) {
    setFruitsDemandes((prev) => {
      const exists = prev.some((f) => f.toLowerCase() === fruit.toLowerCase());
      return exists
        ? prev.filter((f) => f.toLowerCase() !== fruit.toLowerCase())
        : [...prev, fruit];
    });
    setAiResume(null);
  }

  function togglePlat(plat: MenuPlatItem) {
    setPlatSelections((prev) => {
      if (prev[plat.id]) {
        const next = { ...prev };
        delete next[plat.id];
        return next;
      }
      const suggested = plat.uniteMesure.toLowerCase().includes("plateau")
        ? Math.max(plat.minCommande, Math.ceil(nombreInvites / 10))
        : Math.max(plat.minCommande, nombreInvites);
      return { ...prev, [plat.id]: suggested };
    });
  }

  function updatePlatQty(plat: MenuPlatItem, delta: number) {
    setPlatSelections((prev) => {
      const current = prev[plat.id] ?? plat.minCommande;
      const next = Math.max(plat.minCommande, current + delta);
      return { ...prev, [plat.id]: next };
    });
  }

  function toggleService(service: DevisServiceItem) {
    setServiceSelections((prev) => {
      if (prev[service.id]) {
        const next = { ...prev };
        delete next[service.id];
        return next;
      }
      const defaultQty =
        service.typeTarification === "FORFAIT"
          ? 1
          : service.typeTarification === "PAR_INVITE"
            ? nombreInvites
            : 2;
      return { ...prev, [service.id]: defaultQty };
    });
  }

  function updateServiceQty(service: DevisServiceItem, qty: number) {
    setServiceSelections((prev) => ({
      ...prev,
      [service.id]: Math.max(1, qty),
    }));
  }

  function canGoNext(): boolean {
    if (step === 1) {
      if (!dateEvenement || !lieuEvenement.trim() || nombreInvites < 1) {
        toast.error("Champs requis", "Veuillez renseigner la date, le lieu et le nombre d'invités.");
        return false;
      }
      if (blockedReason) {
        toast.error("Date indisponible", blockedReason);
        return false;
      }
    }
    if (step === 2) {
      if (modeCreation === "CATALOGUE" && totals.lignes.length === 0) {
        toast.error("Aucun plat sélectionné", "Sélectionnez au moins un plat pour continuer.");
        return false;
      }
      if (modeCreation === "SUR_MESURE_IA") {
        if (effectivePrixParPlat <= 0) {
          toast.error("Budget requis", "Choisissez une formule ou indiquez un prix par plat.");
          return false;
        }
        if (
          elementsDemandes.length === 0 &&
          fruitsDemandes.length === 0 &&
          demandeTexteLibre.trim().length < 3
        ) {
          toast.error(
            "Menu requis",
            "Écrivez ou ajoutez les nourritures ou fruits souhaités pour votre fête.",
          );
          return false;
        }
        if (isLimitExceeded && maxNourrituresLimit !== null) {
          toast.error(
            "Limite de nourritures dépassée",
            `Retirez ${elementsDemandes.length - maxNourrituresLimit} nourriture(s) ou choisissez une formule supérieure.`,
          );
          return false;
        }
      }
    }
    return true;
  }

  async function handleSubmit() {
    if (!user) {
      if (!clientNom.trim() || !clientPrenom.trim() || !clientEmail.trim() || !clientTelephone.trim()) {
        toast.error("Coordonnées requises", "Veuillez compléter vos informations client.");
        return;
      }
    }

    setSubmitting(true);
    try {
      const payload = {
        modeCreation,
        typeEvenement,
        dateEvenement,
        heureLivraison,
        lieuEvenement,
        adresseNormalisee,
        latitude,
        longitude,
        nombreInvites,
        notesClient,
        lignes:
          modeCreation === "CATALOGUE"
            ? totals.lignes.map((l) => ({ platId: l.plat.id, quantite: l.quantite }))
            : [],
        options: totals.opts.map((o) => ({ optionId: o.service.id, quantite: o.quantite })),
        ...(modeCreation === "SUR_MESURE_IA"
          ? {
              formulePlatId: selectedFormuleId,
              prixParPlat: effectivePrixParPlat,
              demandeTexteLibre:
                demandeTexteLibre.trim() ||
                [...elementsDemandes, ...fruitsDemandes].join(", "),
              elementsDemandes,
              fruitsDemandes,
              resumeIA: aiResume,
              alertesIA: displayedAlertes.map((a) => a.message),
            }
          : {}),
        ...(user
          ? {}
          : {
              clientInfo: {
                nom: clientNom,
                prenom: clientPrenom,
                email: clientEmail,
                telephone: clientTelephone,
                entreprise: clientEntreprise,
                ...(clientPassword ? { password: clientPassword } : {}),
              },
            }),
      };

      const res = await fetch("/api/devis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Impossible d'enregistrer le devis.");
      }

      try {
        window.localStorage.removeItem(DEVIS_PRESELECTION_KEY);
      } catch {
        // ignore
      }

      setCreatedDevis(json.devis);
      toast.success("Devis enregistré", `Référence : ${json.devis.reference}`);
    } catch (err) {
      toast.error(
        "Erreur lors de l'enregistrement",
        err instanceof Error ? err.message : "Veuillez réessayer.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  function handleExportPdf() {
    if (!createdDevis) return;
    downloadDocumentPdf(
      {
        kind: "DEVIS",
        reference: createdDevis.reference,
        dateDocument: new Date(),
        statutDevis: "EN_ATTENTE",
        typeEvenement: createdDevis.typeEvenement,
        dateEvenement: createdDevis.dateEvenement,
        heureLivraison: createdDevis.heureLivraison,
        lieuEvenement: createdDevis.adresseNormalisee || createdDevis.lieuEvenement,
        nombreInvites: createdDevis.nombreInvites,
        client: createdDevis.client,
        lignes:
          createdDevis.lignes.length > 0
            ? createdDevis.lignes.map((l) => ({
                nom: l.plat.nom,
                uniteMesure: l.plat.uniteMesure,
                quantite: l.quantite,
                prixUnitaireApplique: l.prixUnitaireApplique,
                sousTotal: l.sousTotal,
              }))
            : createdDevis.prixParPlat
              ? [
                  {
                    nom: `Menu sur mesure (${(createdDevis.elementsDemandes ?? []).join(", ")}${(createdDevis.fruitsDemandes ?? []).length > 0 ? ` — Fruits : ${(createdDevis.fruitsDemandes ?? []).join(", ")}` : ""})`,
                    uniteMesure: "par personne",
                    quantite: createdDevis.nombreInvites,
                    prixUnitaireApplique: Number(createdDevis.prixParPlat),
                    sousTotal: Number(createdDevis.prixParPlat) * createdDevis.nombreInvites,
                  },
                ]
              : [],
        options: createdDevis.options.map((o) => ({
          nom: o.option.nom,
          quantite: o.quantite,
          prixApplique: o.prixApplique,
          sousTotal: o.sousTotal,
        })),
        remise: 0,
        totalHT: createdDevis.totalHT,
        totalTTC: createdDevis.totalTTC,
        notesClient: createdDevis.notesClient,
      },
      parametres,
    );
  }

  if (createdDevis) {
    return (
      <Card elevated className="max-w-2xl mx-auto p-6 sm:p-8 text-center space-y-6">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emeraude/15 border border-emeraude/40 text-emeraude">
          <CheckCircle2 className="h-9 w-9" />
        </div>
        <div className="space-y-2">
          <Badge tone="emerald">Demande transmise à l&apos;équipe</Badge>
          <h2 className="text-2xl font-bold text-fg">
            Devis {createdDevis.reference}
          </h2>
          <p className="text-sm text-fg-muted">
            Votre demande pour un <strong>{createdDevis.typeEvenement}</strong> de{" "}
            <strong>{createdDevis.nombreInvites} plats</strong> le{" "}
            {formatDateFr(createdDevis.dateEvenement)} a bien été envoyée à l&apos;administrateur.
          </p>
        </div>

        {createdDevis.resumeIA && (
          <div className="rounded-2xl border border-ambre/40 bg-ambre/10 p-4 text-left text-sm text-fg whitespace-pre-line">
            {createdDevis.resumeIA}
          </div>
        )}

        <div className="text-left">
          <LocationMapCard
            lieu={createdDevis.lieuEvenement}
            adresseNormalisee={createdDevis.adresseNormalisee}
            latitude={createdDevis.latitude}
            longitude={createdDevis.longitude}
            heightClass="h-44"
          />
        </div>

        <div className="rounded-2xl border border-border bg-surface p-5 text-left space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-fg-muted">Total HT</span>
            <span className="font-semibold text-fg">
              {formatMoney(createdDevis.totalHT, parametres.devisePrincipale)}
            </span>
          </div>
          <div className="flex justify-between text-base font-bold pt-2 border-t border-border">
            <span className="text-fg">Total TTC estimé</span>
            <span className="text-ambre">
              {formatMoney(createdDevis.totalTTC, parametres.devisePrincipale)}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap justify-center gap-3">
          <Button variant="primary" onClick={handleExportPdf}>
            <Download className="h-4 w-4" />
            Télécharger le PDF
          </Button>
          <Link href="/mon-compte">
            <Button variant="outline">Voir mon espace client</Button>
          </Link>
        </div>

        <div className="pt-4 border-t border-border flex flex-col items-center gap-2">
          <p className="text-xs text-fg-muted">
            Une précision urgente sur votre demande ?
          </p>
          <ContactActions
            parametres={parametres}
            reference={createdDevis.reference}
            labelPrefix="mon devis"
          />
        </div>
      </Card>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="space-y-6">
        {/* Barre d'étapes */}
        <div className="grid grid-cols-4 gap-2">
          {STEPS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                if (s.id < step) setStep(s.id);
              }}
              className={cn(
                "rounded-xl border px-2 py-2.5 text-center transition-colors",
                step === s.id
                  ? "bg-ambre text-blanc border-ambre font-semibold"
                  : s.id < step
                    ? "bg-emeraude/15 text-emeraude border-emeraude/35 cursor-pointer font-semibold"
                    : "bg-surface text-fg-muted border-border",
              )}
            >
              <span className="block text-[11px] opacity-80">Étape {s.id}</span>
              <span className="text-xs sm:text-sm truncate block">{s.title}</span>
            </button>
          ))}
        </div>

        {/* Étape 1 : Événement & Géolocalisation */}
        {step === 1 && (
          <Card className="space-y-5">
            <div>
              <h2 className="text-xl font-bold text-fg">
                Informations de l&apos;événement & localisation
              </h2>
              <p className="text-sm text-fg-muted">
                Indiquez la date, le nombre de plats/invités et localisez l&apos;endroit exact du service sur la carte.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Select
                id="typeEvenement"
                label="Type d'événement"
                value={typeEvenement}
                onChange={(e) => setTypeEvenement(e.target.value)}
                required
              >
                {EVENT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </Select>

              <Input
                id="nombreInvites"
                label="Nombre de plats / d'invités"
                type="number"
                min={1}
                max={10000}
                value={nombreInvites}
                onChange={(e) =>
                  setNombreInvites(Math.max(1, Number(e.target.value) || 1))
                }
                required
              />

              <Input
                id="dateEvenement"
                label="Date de l'événement"
                type="date"
                value={dateEvenement}
                onChange={(e) => setDateEvenement(e.target.value)}
                required
                error={
                  blockedReason
                    ? `Date indisponible : ${blockedReason}`
                    : undefined
                }
              />

              <Input
                id="heureLivraison"
                label="Heure de livraison / service"
                type="time"
                value={heureLivraison}
                onChange={(e) => setHeureLivraison(e.target.value)}
                required
              />
            </div>

            <div className="space-y-3 pt-2 border-t border-border">
              <div className="flex flex-col sm:flex-row gap-2 sm:items-end">
                <div className="flex-1">
                  <Input
                    id="lieuEvenement"
                    label="Lieu exact où le service sera rendu"
                    placeholder="Ex: Salle La Grâce, Goma / Cocody Riviera Golf, Abidjan"
                    value={lieuEvenement}
                    onChange={(e) => setLieuEvenement(e.target.value)}
                    required
                  />
                </div>
                <Button
                  type="button"
                  variant="outline"
                  loading={geocoding}
                  onClick={() => void handleGeocode()}
                >
                  <Search className="h-4 w-4" />
                  Localiser sur la carte
                </Button>
              </div>

              {geoResults.length > 1 && (
                <div className="space-y-1.5 rounded-xl border border-border bg-surface p-2.5">
                  <p className="text-[11px] font-semibold uppercase text-fg-muted px-1">
                    Choisissez l&apos;adresse exacte :
                  </p>
                  {geoResults.map((res, idx) => (
                    <button
                      key={`${res.latitude}-${res.longitude}-${idx}`}
                      type="button"
                      onClick={() => {
                        setAdresseNormalisee(res.displayName);
                        setLatitude(res.latitude);
                        setLongitude(res.longitude);
                      }}
                      className={cn(
                        "w-full text-left flex items-start gap-2 rounded-lg px-2.5 py-2 text-xs transition-colors cursor-pointer",
                        latitude === res.latitude && longitude === res.longitude
                          ? "bg-ambre/15 text-ambre font-semibold"
                          : "hover:bg-bg text-fg",
                      )}
                    >
                      <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                      <span>{res.displayName}</span>
                    </button>
                  ))}
                </div>
              )}

              {(lieuEvenement.trim().length > 2 || latitude !== null) && (
                <LocationMapCard
                  lieu={lieuEvenement}
                  adresseNormalisee={adresseNormalisee}
                  latitude={latitude}
                  longitude={longitude}
                  heightClass="h-52"
                />
              )}
            </div>

            {blockedDates.length > 0 && (
              <div className="rounded-xl border border-corail/35 bg-corail/10 p-3.5 text-xs space-y-1.5">
                <p className="font-semibold text-corail flex items-center gap-1.5">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  Dates déjà bloquées par l&apos;équipe
                </p>
                <div className="flex flex-wrap gap-2">
                  {blockedDates.map((d) => (
                    <Badge key={d.id} tone="coral">
                      <CalendarDays className="h-3 w-3" />
                      {formatDateFr(d.date)} · {d.motif}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </Card>
        )}

        {/* Étape 2 : Choix du mode (IA Gemini par défaut / Catalogue) */}
        {step === 2 && (
          <Card className="space-y-6">
            <div className="grid sm:grid-cols-2 gap-2 rounded-2xl border border-border bg-surface p-1.5">
              <button
                type="button"
                onClick={() => setModeCreation("SUR_MESURE_IA")}
                className={cn(
                  "flex items-center justify-center gap-2 rounded-xl py-2.5 px-3 text-sm font-semibold transition-colors cursor-pointer",
                  modeCreation === "SUR_MESURE_IA"
                    ? "bg-ambre text-blanc"
                    : "text-fg-muted hover:text-fg",
                )}
              >
                <Sparkles className="h-4 w-4" />
                Décrire mon menu (IA Gemini)
              </button>
              <button
                type="button"
                onClick={() => setModeCreation("CATALOGUE")}
                className={cn(
                  "flex items-center justify-center gap-2 rounded-xl py-2.5 px-3 text-sm font-semibold transition-colors cursor-pointer",
                  modeCreation === "CATALOGUE"
                    ? "bg-ambre text-blanc"
                    : "text-fg-muted hover:text-fg",
                )}
              >
                <UtensilsCrossed className="h-4 w-4" />
                Choisir dans le catalogue
              </button>
            </div>

            {modeCreation === "SUR_MESURE_IA" ? (
              <div className="space-y-6">
                {/* Choix de la formule / prix par plat */}
                <div className="space-y-3">
                  <div>
                    <h2 className="text-lg font-bold text-fg">
                      1. Choisissez votre type de plat (prix par personne)
                    </h2>
                    <p className="text-xs text-fg-muted">
                      Toutes les nourritures sont permises sur chaque formule. Seul le nombre maximum de nourritures différentes est strictement respecté.
                    </p>
                  </div>

                  {formules.length > 0 ? (
                    <div className="grid gap-3 sm:grid-cols-3">
                      {formules.map((f) => {
                        const active = selectedFormuleId === f.id;
                        return (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => {
                              setSelectedFormuleId(f.id);
                              setCustomPrixParPlat(String(f.prixParPlat));
                            }}
                            className={cn(
                              "text-left rounded-2xl border p-4 transition-all cursor-pointer space-y-2",
                              active
                                ? "border-ambre bg-ambre/10 shadow-sm"
                                : "border-border bg-bg hover:border-ambre/60",
                            )}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-lg font-extrabold text-ambre">
                                {formatMoney(f.prixParPlat, parametres.devisePrincipale)}
                              </span>
                              <Badge tone={active ? "emerald" : "neutral"}>
                                Max {f.maxNourritures}
                              </Badge>
                            </div>
                            <p className="text-sm font-bold text-fg">{f.nom}</p>
                            {f.description && (
                              <p className="text-[11px] text-fg-muted line-clamp-2">
                                {f.description}
                              </p>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <Input
                      label={`Budget souhaité par plat (${parametres.devisePrincipale})`}
                      type="number"
                      min={0.5}
                      step="0.5"
                      value={customPrixParPlat}
                      onChange={(e) => setCustomPrixParPlat(e.target.value)}
                    />
                  )}
                </div>

                {/* Saisie libre analysée par Gemini */}
                <div className="space-y-3">
                  <div>
                    <h2 className="text-lg font-bold text-fg">
                      2. Écrivez ce que vous voulez dans votre fête
                    </h2>
                    <p className="text-xs text-fg-muted">
                      Exemple : « Je veux {nombreInvites} plats à {formatMoney(effectivePrixParPlat || 5, parametres.devisePrincipale)} avec viande, banane, arachides, frites, sambaza et mashanza. »
                    </p>
                  </div>

                  <Textarea
                    id="demandeTexteLibre"
                    value={demandeTexteLibre}
                    onChange={(e) => setDemandeTexteLibre(e.target.value)}
                    rows={4}
                    placeholder="Décrivez librement vos nourritures, accompagnements, boissons et fruits (ex: viande, banane, frites, sambaza, avec mangue et ananas en fruits)..."
                  />

                  <Button
                    type="button"
                    variant="primary"
                    loading={analysing}
                    onClick={() => void handleAnalyseIA()}
                  >
                    <Sparkles className="h-4 w-4" />
                    Analyser ma demande avec Gemini IA
                  </Button>
                </div>

                {/* Nourritures sélectionnées / détectées (limite stricte maxNourritures) */}
                <div className="space-y-4 rounded-2xl border border-border-strong bg-surface p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-fg">
                        Nourritures sélectionnées
                      </h3>
                      {aiEngine && (
                        <Badge tone="amber">
                          {aiEngine === "gemini" ? "Gemini IA" : "Analyse locale"}
                        </Badge>
                      )}
                    </div>
                    <Badge
                      tone={
                        isLimitExceeded
                          ? "coral"
                          : isLimitReached
                            ? "amber"
                            : "emerald"
                      }
                    >
                      {elementsDemandes.length}
                      {maxNourrituresLimit !== null ? ` / ${maxNourrituresLimit}` : ""} nourriture(s)
                    </Badge>
                  </div>

                  {elementsDemandes.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {elementsDemandes.map((item) => (
                        <span
                          key={item}
                          className="inline-flex items-center gap-1.5 rounded-full border border-ambre/40 bg-ambre/15 px-3 py-1 text-xs font-semibold text-fg"
                        >
                          {item}
                          <button
                            type="button"
                            onClick={() => {
                              setElementsDemandes((prev) => prev.filter((x) => x !== item));
                              setAiResume(null);
                            }}
                            aria-label={`Retirer ${item}`}
                            className="hover:text-corail cursor-pointer"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-fg-muted">
                      Toutes les nourritures sont permises (viande, poisson, frites, sambaza, mashanza, beignets...). Ajoutez-les ci-dessous ou lancez l&apos;analyse IA.
                    </p>
                  )}

                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={newFoodChip}
                      disabled={isLimitReached}
                      onChange={(e) => setNewFoodChip(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddFoodChip();
                        }
                      }}
                      placeholder={
                        isLimitReached && maxNourrituresLimit !== null
                          ? `Maximum atteint (${maxNourrituresLimit}/${maxNourrituresLimit})`
                          : "Ajouter une nourriture (ex: viande, poisson, beignets...)"
                      }
                      className="flex-1 rounded-xl border border-border-strong bg-bg px-3 py-2 text-xs text-fg focus:border-ambre focus:outline-none disabled:opacity-60 disabled:cursor-not-allowed"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isLimitReached}
                      onClick={handleAddFoodChip}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Ajouter
                    </Button>
                  </div>

                  {isLimitReached && !isLimitExceeded && maxNourrituresLimit !== null && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-ambre/40 bg-ambre/10 px-3 py-2 text-xs text-fg">
                      <span>
                        Maximum atteint ({maxNourrituresLimit} nourritures différentes pour cette formule).
                      </span>
                      {nextUpgradeFormule && (
                        <Button
                          type="button"
                          variant="primary"
                          size="sm"
                          onClick={() => {
                            setSelectedFormuleId(nextUpgradeFormule.id);
                            setCustomPrixParPlat(String(nextUpgradeFormule.prixParPlat));
                            toast.success(
                              "Formule mise à jour",
                              `Passé à ${nextUpgradeFormule.nom} (jusqu'à ${nextUpgradeFormule.maxNourritures} nourritures).`,
                            );
                          }}
                        >
                          Passer à {nextUpgradeFormule.nom} (max {nextUpgradeFormule.maxNourritures})
                        </Button>
                      )}
                    </div>
                  )}
                </div>

                {/* Alerte stricte si le nombre maximum de nourritures est dépassé */}
                {displayedAlertes.length > 0 && (
                  <div className="space-y-2.5 rounded-2xl border border-corail/50 bg-corail/10 p-4">
                    <p className="text-sm font-bold text-corail flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 shrink-0" />
                      Nombre maximum de nourritures dépassé
                    </p>
                    <ul className="space-y-2">
                      {displayedAlertes.map((al, i) => (
                        <li
                          key={`${al.element}-${i}`}
                          className="rounded-xl bg-bg/90 border border-corail/30 px-3 py-2.5 text-xs text-fg flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                        >
                          <span>{al.message}</span>
                          {al.formuleSuggereeId && (
                            <Button
                              type="button"
                              variant="primary"
                              size="sm"
                              onClick={() => {
                                setSelectedFormuleId(al.formuleSuggereeId);
                                const target = formules.find((f) => f.id === al.formuleSuggereeId);
                                if (target) setCustomPrixParPlat(String(target.prixParPlat));
                                toast.success(
                                  "Formule mise à jour",
                                  `Passé à ${target?.nom ?? "la formule supérieure"}.`,
                                );
                              }}
                            >
                              Passer à {al.prixRequis ? formatMoney(al.prixRequis, parametres.devisePrincipale) : "supérieure"}
                            </Button>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Section dédiée : Fruits souhaités */}
                <div className="space-y-4 rounded-2xl border border-emeraude/40 bg-emeraude/5 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-fg">
                        3. Fruits souhaités (section dédiée)
                      </h3>
                      <p className="text-[11px] text-fg-muted">
                        Précisez les fruits à prévoir pour votre événement (hors limite des nourritures du plat).
                      </p>
                    </div>
                    <Badge tone="emerald">{fruitsDemandes.length} fruit(s)</Badge>
                  </div>

                  {/* Suggestions rapides */}
                  <div className="flex flex-wrap gap-1.5">
                    {FRUIT_SUGGESTIONS.map((fruit) => {
                      const active = fruitsDemandes.some(
                        (f) => f.toLowerCase() === fruit.toLowerCase(),
                      );
                      return (
                        <button
                          key={fruit}
                          type="button"
                          onClick={() => toggleFruitSuggestion(fruit)}
                          className={cn(
                            "rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer",
                            active
                              ? "border-emeraude bg-emeraude text-blanc"
                              : "border-border bg-bg text-fg-muted hover:border-emeraude hover:text-fg",
                          )}
                        >
                          {active ? `✓ ${fruit}` : `+ ${fruit}`}
                        </button>
                      );
                    })}
                  </div>

                  {/* Fruits sélectionnés */}
                  {fruitsDemandes.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {fruitsDemandes.map((fruit) => (
                        <span
                          key={fruit}
                          className="inline-flex items-center gap-1.5 rounded-full border border-emeraude/45 bg-emeraude/15 px-3 py-1 text-xs font-semibold text-fg"
                        >
                          {fruit}
                          <button
                            type="button"
                            onClick={() => {
                              setFruitsDemandes((prev) => prev.filter((x) => x !== fruit));
                              setAiResume(null);
                            }}
                            aria-label={`Retirer ${fruit}`}
                            className="hover:text-corail cursor-pointer"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Saisie libre de fruit */}
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={newFruitChip}
                      onChange={(e) => setNewFruitChip(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddFruitChip();
                        }
                      }}
                      placeholder="Ajouter un autre fruit (ex: corossol, safou, kiwi...)"
                      className="flex-1 rounded-xl border border-border-strong bg-bg px-3 py-2 text-xs text-fg focus:border-emeraude focus:outline-none"
                    />
                    <Button type="button" variant="outline" size="sm" onClick={handleAddFruitChip}>
                      <Plus className="h-3.5 w-3.5" />
                      Ajouter
                    </Button>
                  </div>
                </div>

                {(elementsDemandes.length > 0 || fruitsDemandes.length > 0) &&
                  displayedAlertes.length === 0 && (
                    <div className="rounded-xl border border-emeraude/40 bg-emeraude/10 p-3.5 text-xs text-fg space-y-1">
                      <p className="font-bold text-emeraude flex items-center gap-1.5">
                        <CheckCircle2 className="h-4 w-4" />
                        Résumé qui sera transmis à l&apos;administrateur
                      </p>
                      <p className="text-fg-muted whitespace-pre-line">
                        {aiResume ||
                          [
                            `${nombreInvites} plats ${activeFormule ? `« ${activeFormule.nom} » ` : ""}à ${formatMoney(effectivePrixParPlat, parametres.devisePrincipale)}`,
                            elementsDemandes.length > 0
                              ? `Nourritures (${elementsDemandes.length}${maxNourrituresLimit !== null ? `/${maxNourrituresLimit}` : ""}) : ${elementsDemandes.join(", ")}`
                              : "",
                            fruitsDemandes.length > 0
                              ? `Fruits (${fruitsDemandes.length}) : ${fruitsDemandes.join(", ")}`
                              : "",
                          ]
                            .filter(Boolean)
                            .join("\n")}
                      </p>
                    </div>
                  )}
              </div>
            ) : (
              /* Mode Catalogue classique */
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-bold text-fg">Sélection des plats du catalogue</h2>
                  <p className="text-sm text-fg-muted">
                    Quantités suggérées automatiquement pour {nombreInvites} invités (minimum respecté).
                  </p>
                </div>

                {categories.map((cat) => {
                  const catPlats = plats.filter((p) => p.categoryId === cat.id);
                  if (catPlats.length === 0) return null;
                  return (
                    <div key={cat.id} className="space-y-3">
                      <h3 className="text-sm font-bold uppercase tracking-wider text-ambre border-b border-border pb-1.5">
                        {cat.nom}
                      </h3>
                      <div className="space-y-2.5">
                        {catPlats.map((plat) => {
                          const qty = platSelections[plat.id] ?? 0;
                          const selected = qty > 0;
                          return (
                            <div
                              key={plat.id}
                              className={cn(
                                "rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors",
                                selected
                                  ? "border-ambre bg-ambre/5"
                                  : "border-border bg-bg hover:border-border-strong",
                              )}
                            >
                              <div className="space-y-1 min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <p className="font-semibold text-sm text-fg">
                                    {plat.nom}
                                  </p>
                                  <Badge tone="amber">
                                    {formatMoney(plat.prixUnitaire, parametres.devisePrincipale)}
                                  </Badge>
                                </div>
                                <p className="text-xs text-fg-muted">
                                  {plat.uniteMesure} · minimum {plat.minCommande}
                                </p>
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                {selected ? (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => updatePlatQty(plat, -1)}
                                      className="h-8 w-8 rounded-lg border border-border-strong flex items-center justify-center text-fg hover:border-ambre cursor-pointer"
                                      aria-label="Diminuer la quantité"
                                    >
                                      <Minus className="h-3.5 w-3.5" />
                                    </button>
                                    <input
                                      type="number"
                                      min={plat.minCommande}
                                      value={qty}
                                      onChange={(e) => {
                                        const val = Number.parseInt(e.target.value, 10);
                                        if (Number.isInteger(val) && val >= plat.minCommande) {
                                          setPlatSelections((prev) => ({
                                            ...prev,
                                            [plat.id]: val,
                                          }));
                                        }
                                      }}
                                      className="w-16 rounded-lg border border-border-strong bg-bg px-2 py-1 text-center text-sm font-semibold text-fg"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => updatePlatQty(plat, 1)}
                                      className="h-8 w-8 rounded-lg border border-border-strong flex items-center justify-center text-fg hover:border-ambre cursor-pointer"
                                      aria-label="Augmenter la quantité"
                                    >
                                      <Plus className="h-3.5 w-3.5" />
                                    </button>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => togglePlat(plat)}
                                      className="text-corail"
                                    >
                                      Retirer
                                    </Button>
                                  </>
                                ) : (
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => togglePlat(plat)}
                                  >
                                    <Plus className="h-3.5 w-3.5" />
                                    Ajouter
                                  </Button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        )}

        {/* Étape 3 : Services */}
        {step === 3 && (
          <Card className="space-y-5">
            <div>
              <h2 className="text-xl font-bold text-fg">
                Options & services complémentaires
              </h2>
              <p className="text-sm text-fg-muted">
                Ajoutez du personnel, du matériel ou la livraison selon vos besoins.
              </p>
            </div>

            <div className="space-y-3">
              {services.map((service) => {
                const qty = serviceSelections[service.id] ?? 0;
                const selected = qty > 0;
                const computedQty =
                  service.typeTarification === "FORFAIT"
                    ? 1
                    : service.typeTarification === "PAR_INVITE"
                      ? nombreInvites
                      : qty;
                return (
                  <div
                    key={service.id}
                    className={cn(
                      "rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4",
                      selected ? "border-ambre bg-ambre/5" : "border-border bg-bg",
                    )}
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold text-sm text-fg">
                          {service.nom}
                        </p>
                        <Badge tone="neutral">
                          {CATEGORIE_SERVICE_LABELS[service.categorieService]}
                        </Badge>
                        <Badge tone="amber">
                          {TYPE_TARIFICATION_LABELS[service.typeTarification]}
                        </Badge>
                      </div>
                      <p className="text-xs text-fg-muted">
                        {service.description}
                      </p>
                      <p className="text-xs font-semibold text-fg">
                        {formatMoney(service.prix, parametres.devisePrincipale)}
                        {service.typeTarification === "PAR_INVITE" &&
                          ` × ${nombreInvites} invités`}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {selected ? (
                        <>
                          {service.typeTarification === "PAR_UNITE" && (
                            <input
                              type="number"
                              min={1}
                              value={computedQty}
                              onChange={(e) =>
                                updateServiceQty(service, Number(e.target.value) || 1)
                              }
                              className="w-16 rounded-lg border border-border-strong bg-bg px-2 py-1 text-center text-sm font-semibold text-fg"
                            />
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => toggleService(service)}
                            className="text-corail"
                          >
                            Retirer
                          </Button>
                        </>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => toggleService(service)}
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Ajouter
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        )}

        {/* Étape 4 : Validation */}
        {step === 4 && (
          <Card className="space-y-5">
            <div>
              <h2 className="text-xl font-bold text-fg">
                Coordonnées & validation du devis
              </h2>
              <p className="text-sm text-fg-muted">
                {user
                  ? `Devis rattaché à votre compte (${user.prenom} ${user.nom}).`
                  : "Renseignez vos coordonnées pour créer votre espace client et retrouver ce devis."}
              </p>
            </div>

            {!user && (
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  id="clientPrenom"
                  label="Prénom"
                  value={clientPrenom}
                  onChange={(e) => setClientPrenom(e.target.value)}
                  required
                />
                <Input
                  id="clientNom"
                  label="Nom"
                  value={clientNom}
                  onChange={(e) => setClientNom(e.target.value)}
                  required
                />
                <Input
                  id="clientEmail"
                  label="Email"
                  type="email"
                  value={clientEmail}
                  onChange={(e) => setClientEmail(e.target.value)}
                  required
                />
                <Input
                  id="clientTelephone"
                  label="Téléphone / WhatsApp"
                  value={clientTelephone}
                  onChange={(e) => setClientTelephone(e.target.value)}
                  required
                />
                <Input
                  id="clientEntreprise"
                  label="Entreprise (optionnel)"
                  value={clientEntreprise}
                  onChange={(e) => setClientEntreprise(e.target.value)}
                />
                <Input
                  id="clientPassword"
                  label="Mot de passe de votre espace (optionnel)"
                  type="password"
                  hint="8 caractères min. pour vous reconnecter facilement."
                  value={clientPassword}
                  onChange={(e) => setClientPassword(e.target.value)}
                />
              </div>
            )}

            <Textarea
              id="notesClient"
              label="Notes & précisions complémentaires"
              placeholder="Allergies particulières, contraintes d'accès, horaires..."
              value={notesClient}
              onChange={(e) => setNotesClient(e.target.value)}
              rows={3}
            />

            <LocationMapCard
              lieu={lieuEvenement}
              adresseNormalisee={adresseNormalisee}
              latitude={latitude}
              longitude={longitude}
              heightClass="h-44"
            />
          </Card>
        )}

        {/* Boutons navigation */}
        <div className="flex items-center justify-between gap-3">
          <Button
            variant="outline"
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            disabled={step === 1 || submitting}
          >
            <ArrowLeft className="h-4 w-4" />
            Précédent
          </Button>

          {step < 4 ? (
            <Button
              variant="primary"
              onClick={() => {
                if (canGoNext()) setStep((s) => Math.min(4, s + 1));
              }}
            >
              Étape suivante
              <ArrowRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button
              variant="emerald"
              size="lg"
              loading={submitting}
              onClick={handleSubmit}
            >
              <Sparkles className="h-4 w-4" />
              Envoyer ma demande
            </Button>
          )}
        </div>
      </div>

      {/* Récapitulatif en temps réel */}
      <aside className="lg:sticky lg:top-24 self-start space-y-4">
        <Card elevated className="space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <h3 className="font-bold text-fg">Estimation en direct</h3>
            <Badge tone="amber">
              <Users className="h-3 w-3" />
              {nombreInvites}
            </Badge>
          </div>

          <div className="text-xs text-fg-muted space-y-1">
            <p>
              <strong className="text-fg">{typeEvenement}</strong>
              {dateEvenement ? ` · ${formatDateFr(dateEvenement)}` : ""}
            </p>
            {(adresseNormalisee || lieuEvenement) && (
              <p className="flex items-start gap-1 text-fg-muted">
                <MapPin className="h-3.5 w-3.5 text-ambre shrink-0 mt-0.5" />
                <span className="line-clamp-2">{adresseNormalisee || lieuEvenement}</span>
              </p>
            )}
          </div>

          <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
            {modeCreation === "SUR_MESURE_IA" ? (
              <div className="space-y-2 text-xs">
                <div className="flex justify-between gap-2">
                  <span className="text-fg font-semibold">
                    {nombreInvites}× {activeFormule ? activeFormule.nom : `Plat à ${formatMoney(effectivePrixParPlat, parametres.devisePrincipale)}`}
                  </span>
                  <span className="font-semibold text-fg shrink-0">
                    {formatMoney(totals.subPlats, parametres.devisePrincipale)}
                  </span>
                </div>
                {elementsDemandes.length > 0 && (
                  <p className="text-fg-muted leading-relaxed">
                    <strong className="text-fg">Nourritures :</strong> {elementsDemandes.join(" · ")}
                  </p>
                )}
                {fruitsDemandes.length > 0 && (
                  <p className="text-emeraude leading-relaxed">
                    <strong>Fruits :</strong> {fruitsDemandes.join(" · ")}
                  </p>
                )}
              </div>
            ) : totals.lignes.length === 0 ? (
              <p className="text-xs text-fg-muted italic">
                Aucun plat sélectionné pour le moment.
              </p>
            ) : (
              totals.lignes.map((l) => (
                <div key={l.plat.id} className="flex justify-between gap-2 text-xs">
                  <span className="text-fg-muted truncate">
                    {l.quantite}× {l.plat.nom}
                  </span>
                  <span className="font-semibold text-fg shrink-0">
                    {formatMoney(l.sousTotal, parametres.devisePrincipale)}
                  </span>
                </div>
              ))
            )}

            {totals.opts.map((o) => (
              <div key={o.service.id} className="flex justify-between gap-2 text-xs">
                <span className="text-fg-muted truncate">
                  {o.quantite}× {o.service.nom}
                </span>
                <span className="font-semibold text-fg shrink-0">
                  {formatMoney(o.sousTotal, parametres.devisePrincipale)}
                </span>
              </div>
            ))}
          </div>

          <div className="border-t border-border pt-3 space-y-1.5 text-sm">
            <div className="flex justify-between text-fg-muted">
              <span>Sous-total HT</span>
              <span>{formatMoney(totals.totalHT, parametres.devisePrincipale)}</span>
            </div>
            <div className="flex justify-between text-fg-muted">
              <span>Taxe ({parametres.tauxTaxe}%)</span>
              <span>{formatMoney(totals.montantTaxe, parametres.devisePrincipale)}</span>
            </div>
            <div className="flex justify-between text-base font-bold pt-2 border-t border-border">
              <span className="text-fg">Total TTC</span>
              <span className="text-ambre">
                {formatMoney(totals.totalTTC, parametres.devisePrincipale)}
              </span>
            </div>
            <p className="text-[11px] text-emeraude font-medium pt-1">
              Acompte indicatif ({parametres.tauxAcompteDefaut}%) :{" "}
              {formatMoney(totals.acompte, parametres.devisePrincipale)}
            </p>
          </div>
        </Card>
      </aside>
    </div>
  );
}
