import { formatMoney } from "@/lib/format";
import { searchLocations, type GeocodeResult } from "@/lib/geocode";

export interface FormuleInfo {
  id: number;
  nom: string;
  prixParPlat: number;
  maxNourritures: number;
  description: string;
  elementsSuggere: string;
}

export interface RegleNourritureInfo {
  id: number;
  nom: string;
  prixMinPlat: number;
  motif: string;
}

export interface AnalyseAlerte {
  element: string;
  type: "LIMITE_DEPASSEE";
  prixActuel: number;
  prixRequis: number | null;
  formuleSuggereeId: number | null;
  formuleSuggereeNom: string | null;
  message: string;
}

export interface AnalyseDevisResult {
  engine: "gemini" | "local";
  typeEvenement: string | null;
  nombreInvites: number | null;
  prixParPlatDetecte: number | null;
  lieuDetecte: string | null;
  localisation: GeocodeResult | null;
  elementsDemandes: string[];
  fruitsDemandes: string[];
  formuleRetenueId: number | null;
  formuleSuggereeId: number | null;
  maxNourrituresAutorise: number | null;
  compatible: boolean;
  alertes: AnalyseAlerte[];
  notesExtraites: string;
  resumeAdmin: string;
}

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

function capitalize(value: string): string {
  const clean = value.trim();
  if (!clean) return clean;
  return clean.charAt(0).toUpperCase() + clean.slice(1);
}

function uniqueStrings(items: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of items) {
    const cleaned = raw
      .replace(/^[\s•\-*.,;:]+|[\s•\-*.,;:]+$/g, "")
      .replace(/\s+/g, " ")
      .trim();
    if (cleaned.length < 2 || cleaned.length > 60) continue;
    const key = normalizeText(cleaned);
    if (!seen.has(key)) {
      seen.add(key);
      out.push(capitalize(cleaned));
    }
  }
  return out;
}

const EVENT_KEYWORDS: Array<{ label: string; keys: string[] }> = [
  { label: "Mariage", keys: ["mariage", "dot", "noce"] },
  { label: "Anniversaire", keys: ["anniversaire", "birthday"] },
  { label: "Séminaire", keys: ["seminaire", "conference", "reunion", "formation"] },
  { label: "Cocktail", keys: ["cocktail", "aperitif", "inauguration"] },
  { label: "Baptême", keys: ["bapteme", "communion"] },
  { label: "Deuil / Réception", keys: ["deuil", "obseque", "funeraille", "veilee"] },
];

const KNOWN_FOOD_TOKENS = [
  "viande",
  "boeuf",
  "porc",
  "chevre",
  "mouton",
  "poulet",
  "dinde",
  "poisson",
  "capitaine",
  "tilapia",
  "sambaza",
  "ndakala",
  "crevettes",
  "langouste",
  "fruits de mer",
  "brochette",
  "saucisse",
  "banane",
  "banane plantain",
  "alloco",
  "frites",
  "pommes de terre",
  "riz",
  "haricot",
  "haricots",
  "arachides",
  "arachide",
  "mashanza",
  "sombe",
  "pondu",
  "fufu",
  "ugali",
  "chikwangue",
  "lituma",
  "beignet",
  "beignets",
  "attieke",
  "salade",
  "legumes",
  "spaghetti",
  "pates",
  "sauce tomate",
  "mayonnaise",
  "piment",
  "jus",
  "jus naturel",
  "bissap",
  "gingembre",
  "eau",
  "boisson",
  "boissons",
  "soda",
  "dessert",
  "gateau",
];

const KNOWN_FRUIT_TOKENS = [
  "salade de fruits",
  "fruit de la passion",
  "banane dessert",
  "noix de coco",
  "mangue",
  "mangues",
  "ananas",
  "pasteque",
  "pasteques",
  "papaye",
  "papayes",
  "orange",
  "oranges",
  "pomme",
  "pommes",
  "raisin",
  "raisins",
  "melon",
  "melons",
  "fraise",
  "fraises",
  "goyave",
  "goyaves",
  "avocat",
  "avocats",
  "maracuja",
  "passion",
  "corossol",
  "mandarine",
  "mandarines",
  "citron",
  "citrons",
  "kiwi",
  "kiwis",
  "poire",
  "poires",
  "peche",
  "peches",
  "prune",
  "prunes",
  "safou",
  "dattes",
  "datte",
  "coco",
  "banane douce",
];

function dedupeSingularPlural(items: string[]): string[] {
  const deduped = uniqueStrings(items);
  return deduped.filter(
    (item, idx, arr) =>
      !arr.some(
        (other, j) =>
          j !== idx &&
          normalizeText(other).startsWith(normalizeText(item)) &&
          other.length > item.length &&
          other.length - item.length <= 1,
      ),
  );
}

function extractFruitsFallback(text: string): string[] {
  // Retirer "fruits de mer" pour éviter les faux positifs sur le mot "fruits"
  const cleaned = normalizeText(text).replace(/\bfruits?\s+de\s+mer\b/g, " ");
  const found: string[] = [];

  for (const token of KNOWN_FRUIT_TOKENS) {
    const regex = new RegExp(`\\b${token.replace(/\s+/g, "\\s+")}\\b`, "i");
    if (regex.test(cleaned)) {
      // Éviter de dupliquer "banane douce" / "banane dessert" ou "salade de fruits"
      if (token === "passion" && found.includes("fruit de la passion")) continue;
      if (token === "coco" && found.includes("noix de coco")) continue;
      found.push(token);
    }
  }

  // Repérer aussi ce qui suit explicitement "fruits :" / "en fruits"
  const explicitMatch = text.match(
    /(?:fruits?\s*(?::|souhait[eé]s?\s*:|comme|tels?\s+que)|en\s+fruits?)\s*([^\n.!?]+)/i,
  );
  if (explicitMatch?.[1]) {
    const parts = explicitMatch[1]
      .split(/,|;|\+|\bet\b|\bou\b|\n/i)
      .map((s) =>
        s
          .replace(/\b(des|du|de la|de l'|de|les|la|le|un|une|avec|pour|aussi|et)\b/gi, " ")
          .trim(),
      )
      .filter((s) => s.length >= 2 && s.length <= 35);
    found.push(...parts);
  }

  return dedupeSingularPlural(found);
}

function extractFoodListFallback(text: string, fruitsFound: string[]): string[] {
  const norm = normalizeText(text);
  const fruitKeys = new Set(fruitsFound.map((f) => normalizeText(f)));
  const found: string[] = [];

  // 1. Repérer les mots connus dans le texte
  for (const token of KNOWN_FOOD_TOKENS) {
    const regex = new RegExp(`\\b${token.replace(/\s+/g, "\\s+")}\\b`, "i");
    if (regex.test(norm)) {
      // Ne pas confondre "banane" avec "banane dessert" / "banane douce"
      if (
        token === "banane" &&
        !norm.includes("plantain") &&
        (norm.includes("banane dessert") || norm.includes("banane douce"))
      ) {
        continue;
      }
      found.push(token);
    }
  }

  // 2. Compléter avec les listes séparées par virgules / "avec" / "et"
  const afterKeyword = text.match(/(?:avec|contenant|comprenant|nourritures?|plats?\s*:|menu\s*:)\s*([^\n.!?]+)/i);
  const candidateChunk = afterKeyword?.[1] ?? (found.length === 0 ? text : "");
  if (candidateChunk) {
    const parts = candidateChunk
      .split(/,|;|\+|\bet\b|\bou\b|\n/i)
      .map((s) =>
        s
          .replace(/\b(je veux|j'aimerais|nous voulons|pour|un|une|des|du|de la|de l'|de|les|la|le|dans|mon|ma|mes|sa|fete|evenement|plats?|assiettes?|personnes?|invites?|usd|fc|\$|fruits?)\b/gi, " ")
          .replace(/\d+([.,]\d+)?/g, " ")
          .trim(),
      )
      .filter((s) => s.length >= 2 && s.length <= 35);
    found.push(...parts);
  }

  return dedupeSingularPlural(found).filter((item) => {
    const k = normalizeText(item);
    if (k === "fruit" || k === "fruits") return false;
    return !fruitKeys.has(k);
  });
}

function parseLocally(text: string): {
  typeEvenement: string | null;
  nombreInvites: number | null;
  prixParPlatDetecte: number | null;
  lieuDetecte: string | null;
  elementsDemandes: string[];
  fruitsDemandes: string[];
  notesExtraites: string;
} {
  const norm = normalizeText(text);

  let typeEvenement: string | null = null;
  for (const ev of EVENT_KEYWORDS) {
    if (ev.keys.some((k) => norm.includes(k))) {
      typeEvenement = ev.label;
      break;
    }
  }

  const invitesMatch = text.match(
    /(\d{1,5})\s*(?:invit[eé]s?|personnes?|plats?|assiettes?|convives?)/i,
  );
  const nombreInvites = invitesMatch ? Number.parseInt(invitesMatch[1], 10) : null;

  const priceMatch = text.match(
    /(?:à|a|de|plat\s+de|formule\s+de|budget\s+de)?\s*(\d+(?:[.,]\d{1,2})?)\s*(?:\$|usd|dollars?|fc|cdf|xof|fcfa)/i,
  );
  const prixParPlatDetecte = priceMatch
    ? Number.parseFloat(priceMatch[1].replace(",", "."))
    : null;

  const placeMatch = text.match(
    /(?:lieu|adresse|salle|à\s+la\s+salle|au\s+quartier|quartier|avenue|commune)\s*(?::|\s)\s*([^\n,;.!?]+)/i,
  );
  const lieuDetecte = placeMatch?.[1]?.trim() || null;

  const fruitsDemandes = extractFruitsFallback(text);
  const elementsDemandes = extractFoodListFallback(text, fruitsDemandes);

  return {
    typeEvenement,
    nombreInvites,
    prixParPlatDetecte,
    lieuDetecte,
    elementsDemandes,
    fruitsDemandes,
    notesExtraites: "",
  };
}

interface GeminiParsedPayload {
  typeEvenement?: string | null;
  nombreInvites?: number | null;
  prixParPlat?: number | null;
  lieu?: string | null;
  elementsDemandes?: string[];
  fruitsDemandes?: string[];
  notes?: string;
}

async function callGeminiParser(
  text: string,
  formules: FormuleInfo[],
  devise: string,
): Promise<GeminiParsedPayload | null> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;

  const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const systemPrompt = [
    "Tu es un assistant IA expert pour un service traiteur événementiel francophone (Afrique centrale et de l'Ouest).",
    "Analyse la demande libre du client et réponds UNIQUEMENT en JSON valide (aucun texte autour, pas de balise markdown).",
    "Toutes les nourritures sont autorisées sur toutes les formules : ne rejette jamais une nourriture à cause de son prix. Seul le nombre maximum de nourritures différentes (maxNourritures) doit être respecté.",
    "Extrais exactement ces champs :",
    "- typeEvenement: string | null (ex: Mariage, Anniversaire, Séminaire, Cocktail, Baptême, Deuil / Réception)",
    "- nombreInvites: number | null (nombre de plats ou personnes souhaité)",
    `- prixParPlat: number | null (budget unitaire par plat en ${devise})`,
    "- lieu: string | null (adresse, salle, quartier ou ville où rendre le service)",
    "- elementsDemandes: string[] (chaque nourriture/plat/accompagnement/boisson demandé HORS fruits, ex: [\"Viande\", \"Banane\", \"Arachides\", \"Frites\", \"Sambaza\", \"Mashanza\"])",
    "- fruitsDemandes: string[] (chaque fruit demandé séparément, ex: [\"Mangue\", \"Ananas\", \"Pastèque\", \"Papaye\"])",
    "- notes: string (contraintes utiles comme allergies, horaires, livraison, serveurs)",
    `Formules disponibles : ${JSON.stringify(formules.map((f) => ({ nom: f.nom, prix: f.prixParPlat, maxNourritures: f.maxNourritures })))}`,
  ].join("\n");

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [
        {
          role: "user",
          parts: [{ text: `${systemPrompt}\n\nDemande du client :\n${text}` }],
        },
      ],
      generationConfig: {
        temperature: 0.1,
        responseMimeType: "application/json",
      },
    }),
    signal: AbortSignal.timeout(15000),
  });

  if (!response.ok) {
    console.warn("[GEMINI API WARNING]", response.status, await response.text().catch(() => ""));
    return null;
  }

  const data = (await response.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };
  const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) return null;

  const cleaned = rawText
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  return JSON.parse(cleaned) as GeminiParsedPayload;
}

export function evaluateFormuleRules(params: {
  elementsDemandes: string[];
  formuleChoisie: FormuleInfo | null;
  prixParPlat: number | null;
  formules: FormuleInfo[];
  devise: string;
}): {
  alertes: AnalyseAlerte[];
  formuleSuggereeId: number | null;
  compatible: boolean;
} {
  const { elementsDemandes, formuleChoisie, formules, devise } = params;
  const sortedFormules = [...formules].sort((a, b) => a.prixParPlat - b.prixParPlat);
  const alertes: AnalyseAlerte[] = [];

  // Toutes les nourritures sont permises sur chaque formule :
  // seule la limite maximale de nourritures différentes est strictement appliquée.
  let formuleSuggereeId: number | null = null;
  if (formuleChoisie && elementsDemandes.length > formuleChoisie.maxNourritures) {
    const upgradeForCount =
      sortedFormules.find(
        (f) =>
          f.prixParPlat >= formuleChoisie.prixParPlat &&
          f.maxNourritures >= elementsDemandes.length,
      ) ??
      sortedFormules.find((f) => f.maxNourritures >= elementsDemandes.length) ??
      null;

    formuleSuggereeId = upgradeForCount?.id ?? null;

    alertes.push({
      element: `${elementsDemandes.length} nourritures demandées`,
      type: "LIMITE_DEPASSEE",
      prixActuel: formuleChoisie.prixParPlat,
      prixRequis: upgradeForCount?.prixParPlat ?? null,
      formuleSuggereeId: upgradeForCount?.id ?? null,
      formuleSuggereeNom: upgradeForCount?.nom ?? null,
      message: upgradeForCount
        ? `Votre formule « ${formuleChoisie.nom} » (${formatMoney(formuleChoisie.prixParPlat, devise)}) autorise au maximum ${formuleChoisie.maxNourritures} nourritures différentes, mais vous en avez ${elementsDemandes.length}. Retirez ${elementsDemandes.length - formuleChoisie.maxNourritures} élément(s) ou passez à la formule « ${upgradeForCount.nom} » (${formatMoney(upgradeForCount.prixParPlat, devise)}, jusqu'à ${upgradeForCount.maxNourritures} nourritures).`
        : `Votre formule « ${formuleChoisie.nom} » (${formatMoney(formuleChoisie.prixParPlat, devise)}) autorise au maximum ${formuleChoisie.maxNourritures} nourritures différentes, mais vous en avez ${elementsDemandes.length}. Veuillez retirer ${elementsDemandes.length - formuleChoisie.maxNourritures} élément(s) pour continuer.`,
    });
  }

  return {
    alertes,
    formuleSuggereeId,
    compatible: alertes.length === 0,
  };
}

export function buildResumeAdmin(params: {
  clientName?: string;
  nombreInvites: number | null;
  formule: FormuleInfo | null;
  prixParPlat: number | null;
  elementsDemandes: string[];
  fruitsDemandes?: string[];
  typeEvenement: string | null;
  lieu: string | null;
  devise: string;
}): string {
  const name = params.clientName?.trim() || "Le client";
  const qty = params.nombreInvites ?? 0;
  const price = params.formule?.prixParPlat ?? params.prixParPlat ?? 0;
  const labelFormule = params.formule ? `« ${params.formule.nom} » ` : "";
  const total = qty > 0 && price > 0 ? ` (total estimé HT : ${formatMoney(qty * price, params.devise)})` : "";
  const eventText = params.typeEvenement ? ` pour ${params.typeEvenement}` : "";
  const lieuText = params.lieu ? ` à ${params.lieu}` : "";

  const header =
    qty > 0 && price > 0
      ? `${name} veut ${qty} plats ${labelFormule}à ${formatMoney(price, params.devise)} par personne${eventText}${lieuText}${total}.`
      : `${name} souhaite une commande sur mesure${labelFormule}${eventText}${lieuText}.`;

  const sections: string[] = [header];
  if (params.elementsDemandes.length > 0) {
    const list = params.elementsDemandes.map((item) => `• ${item}`).join("\n");
    sections.push(`Nourritures demandées (${params.elementsDemandes.length}) :\n${list}`);
  }
  const fruits = params.fruitsDemandes ?? [];
  if (fruits.length > 0) {
    const fruitList = fruits.map((item) => `• ${item}`).join("\n");
    sections.push(`Fruits demandés (${fruits.length}) :\n${fruitList}`);
  }
  return sections.join("\n");
}

export async function analyseDemandeAvecIA(params: {
  texte: string;
  formulePlatId?: number | null;
  prixParPlat?: number | null;
  nombreInvites?: number | null;
  lieuEvenement?: string | null;
  clientName?: string;
  formules: FormuleInfo[];
  devise: string;
}): Promise<AnalyseDevisResult> {
  const { texte, formules, devise } = params;
  let engine: "gemini" | "local" = "local";

  let parsed: GeminiParsedPayload | null = null;
  try {
    parsed = await callGeminiParser(texte, formules, devise);
    if (parsed) engine = "gemini";
  } catch (err) {
    console.warn("[GEMINI PARSE FALLBACK]", err);
    parsed = null;
  }

  const local = parseLocally(texte);

  const fruitsDemandes = uniqueStrings(
    parsed?.fruitsDemandes && parsed.fruitsDemandes.length > 0
      ? parsed.fruitsDemandes
      : local.fruitsDemandes,
  );
  const fruitKeys = new Set(fruitsDemandes.map((f) => normalizeText(f)));

  const elementsDemandes = uniqueStrings(
    parsed?.elementsDemandes && parsed.elementsDemandes.length > 0
      ? parsed.elementsDemandes
      : local.elementsDemandes,
  ).filter((item) => !fruitKeys.has(normalizeText(item)));
  const typeEvenement = parsed?.typeEvenement || local.typeEvenement || null;
  const nombreInvites =
    params.nombreInvites && params.nombreInvites > 0
      ? params.nombreInvites
      : parsed?.nombreInvites && parsed.nombreInvites > 0
        ? Math.round(parsed.nombreInvites)
        : local.nombreInvites;

  const prixParPlatDetecte =
    typeof parsed?.prixParPlat === "number" && parsed.prixParPlat > 0
      ? parsed.prixParPlat
      : local.prixParPlatDetecte;

  const lieuDetecte =
    (params.lieuEvenement && params.lieuEvenement.trim()) ||
    (parsed?.lieu && parsed.lieu.trim()) ||
    local.lieuDetecte ||
    null;

  // Sélection de la formule active
  const sortedFormules = [...formules].sort((a, b) => a.prixParPlat - b.prixParPlat);
  let formuleRetenue: FormuleInfo | null = null;
  if (params.formulePlatId) {
    formuleRetenue = formules.find((f) => f.id === params.formulePlatId) ?? null;
  }
  if (!formuleRetenue && (params.prixParPlat || prixParPlatDetecte)) {
    const targetPrice = params.prixParPlat ?? prixParPlatDetecte ?? 0;
    formuleRetenue =
      sortedFormules.find((f) => Math.abs(f.prixParPlat - targetPrice) < 0.01) ??
      [...sortedFormules].reverse().find((f) => f.prixParPlat <= targetPrice) ??
      sortedFormules[0] ??
      null;
  }

  const effectivePrice =
    formuleRetenue?.prixParPlat ?? params.prixParPlat ?? prixParPlatDetecte ?? null;

  const { alertes, formuleSuggereeId, compatible } = evaluateFormuleRules({
    elementsDemandes,
    formuleChoisie: formuleRetenue,
    prixParPlat: effectivePrice,
    formules,
    devise,
  });

  let localisation: GeocodeResult | null = null;
  if (lieuDetecte && lieuDetecte.length >= 2) {
    const candidates = await searchLocations(lieuDetecte).catch(() => []);
    localisation = candidates[0] ?? null;
  }

  const resumeAdmin = buildResumeAdmin({
    clientName: params.clientName,
    nombreInvites,
    formule: formuleRetenue,
    prixParPlat: effectivePrice,
    elementsDemandes,
    fruitsDemandes,
    typeEvenement,
    lieu: localisation?.displayName ?? lieuDetecte,
    devise,
  });

  return {
    engine,
    typeEvenement,
    nombreInvites,
    prixParPlatDetecte,
    lieuDetecte,
    localisation,
    elementsDemandes,
    fruitsDemandes,
    formuleRetenueId: formuleRetenue?.id ?? null,
    formuleSuggereeId,
    maxNourrituresAutorise: formuleRetenue?.maxNourritures ?? null,
    compatible,
    alertes,
    notesExtraites: (parsed?.notes ?? "").trim(),
    resumeAdmin,
  };
}
