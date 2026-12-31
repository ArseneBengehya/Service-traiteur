import { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { DEFAULT_PARAMETRES, getPublicParametres } from "@/lib/parametres";
import { DevisSimulator } from "@/components/client/DevisSimulator";
import { Badge } from "@/components/ui/Badge";

export const dynamic = "force-dynamic";

export default async function DevisPage() {
  let parametres = DEFAULT_PARAMETRES;
  let user = null;
  let categories: Array<{ id: number; nom: string; description: string; ordreAffichage: number }> = [];
  let plats: Array<{
    id: number;
    categoryId: number;
    nom: string;
    description: string;
    prixUnitaire: number;
    uniteMesure: string;
    minCommande: number;
    imageUrl: string;
    estDisponible: boolean;
    category: { id: number; nom: string };
    allergenes: Array<{ id: number; nom: string }>;
  }> = [];
  let services: Array<{
    id: number;
    nom: string;
    categorieService: "PERSONNEL" | "MATERIEL" | "LIVRAISON" | "AUTRE";
    typeTarification: "FORFAIT" | "PAR_INVITE" | "PAR_UNITE";
    prix: number;
    description: string;
  }> = [];
  let blockedDates: Array<{ id: number; date: string; motif: string }> = [];
  let formules: Array<{
    id: number;
    nom: string;
    prixParPlat: number;
    maxNourritures: number;
    description: string;
    elementsSuggere: string;
  }> = [];

  try {
    const [p, s, cats, platRows, srvRows, blkRows, formRows] = await Promise.all([
      getPublicParametres(),
      getSession().catch(() => null),
      prisma.category.findMany({
        where: { estActive: true },
        orderBy: [{ ordreAffichage: "asc" }, { nom: "asc" }],
      }),
      prisma.plat.findMany({
        where: { estDisponible: true, category: { estActive: true } },
        include: {
          category: { select: { id: true, nom: true } },
          allergenes: { select: { id: true, nom: true } },
        },
        orderBy: [{ category: { ordreAffichage: "asc" } }, { nom: "asc" }],
      }),
      prisma.optionService.findMany({
        where: { estActif: true },
        orderBy: [{ categorieService: "asc" }, { nom: "asc" }],
      }),
      prisma.dateBloquee.findMany({ orderBy: { date: "asc" } }),
      prisma.formulePlat.findMany({
        where: { estActive: true },
        orderBy: [{ prixParPlat: "asc" }, { nom: "asc" }],
      }),
    ]);

    parametres = p;
    user = s;
    categories = cats;
    plats = platRows.map((r) => ({ ...r, prixUnitaire: Number(r.prixUnitaire) }));
    services = srvRows.map((sv) => ({ ...sv, prix: Number(sv.prix) }));
    blockedDates = blkRows.map((b) => ({
      id: b.id,
      date: b.date.toISOString(),
      motif: b.motif,
    }));
    formules = formRows.map((f) => ({
      id: f.id,
      nom: f.nom,
      prixParPlat: Number(f.prixParPlat),
      maxNourritures: f.maxNourritures,
      description: f.description,
      elementsSuggere: f.elementsSuggere,
    }));
  } catch {
    // Repli propre si DB non connectée
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="max-w-2xl space-y-2">
        <Badge tone="amber">Simulateur intelligent Gemini IA</Badge>
        <h1 className="text-3xl sm:text-4xl font-bold text-fg tracking-tight">
          Composer mon devis sur mesure
        </h1>
        <p className="text-sm sm:text-base text-fg-muted">
          Choisissez votre budget par plat, écrivez simplement ce que vous voulez pour votre fête (nourritures et fruits) et localisez le lieu sur la carte — notre IA structure automatiquement votre commande pour l&apos;équipe.
        </p>
      </div>

      <Suspense fallback={<p className="text-sm text-fg-muted">Chargement du simulateur...</p>}>
        <DevisSimulator
          categories={categories}
          plats={plats}
          services={services}
          blockedDates={blockedDates}
          formules={formules}
          parametres={parametres}
          user={user}
        />
      </Suspense>
    </div>
  );
}
