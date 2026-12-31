import { prisma } from "@/lib/prisma";
import { DEFAULT_PARAMETRES, getPublicParametres } from "@/lib/parametres";
import { MenusClient } from "@/components/client/MenusClient";
import { Badge } from "@/components/ui/Badge";

export const dynamic = "force-dynamic";

export default async function MenusPage() {
  let parametres = DEFAULT_PARAMETRES;
  let categories: Array<{ id: number; nom: string; description: string; ordreAffichage: number }> = [];
  let allergenes: Array<{ id: number; nom: string }> = [];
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

  try {
    const [p, cats, alls, rows] = await Promise.all([
      getPublicParametres(),
      prisma.category.findMany({
        where: { estActive: true },
        orderBy: [{ ordreAffichage: "asc" }, { nom: "asc" }],
      }),
      prisma.allergene.findMany({ orderBy: { nom: "asc" } }),
      prisma.plat.findMany({
        where: { estDisponible: true, category: { estActive: true } },
        include: {
          category: { select: { id: true, nom: true } },
          allergenes: { select: { id: true, nom: true }, orderBy: { nom: "asc" } },
        },
        orderBy: [{ category: { ordreAffichage: "asc" } }, { nom: "asc" }],
      }),
    ]);
    parametres = p;
    categories = cats;
    allergenes = alls;
    plats = rows.map((r) => ({ ...r, prixUnitaire: Number(r.prixUnitaire) }));
  } catch {
    // Repli propre si DB non configurée
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="max-w-2xl space-y-2">
        <Badge tone="amber">Catalogue</Badge>
        <h1 className="text-3xl sm:text-4xl font-bold text-fg tracking-tight">
          Nos menus, plats & formules
        </h1>
        <p className="text-sm sm:text-base text-fg-muted">
          Filtrez par catégorie ou régime alimentaire, consultez les fiches détaillées et
          ajoutez directement vos choix au simulateur de devis.
        </p>
      </div>

      <MenusClient
        categories={categories}
        allergenes={allergenes}
        plats={plats}
        devise={parametres.devisePrincipale}
      />
    </div>
  );
}
