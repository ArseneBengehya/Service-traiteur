"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Check,
  Search,
  ShoppingBag,
  Sparkles,
  UtensilsCrossed,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Drawer } from "@/components/ui/Drawer";
import { useToast } from "@/components/ui/Toast";
import { DishImage } from "@/components/client/DishImage";
import { cn, formatMoney } from "@/lib/format";

export interface MenuCategoryItem {
  id: number;
  nom: string;
  description: string;
  ordreAffichage: number;
}

export interface MenuAllergeneItem {
  id: number;
  nom: string;
}

export interface MenuPlatItem {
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
  allergenes: MenuAllergeneItem[];
}

interface MenusClientProps {
  categories: MenuCategoryItem[];
  allergenes: MenuAllergeneItem[];
  plats: MenuPlatItem[];
  devise: string;
}

export const DEVIS_PRESELECTION_KEY = "traiteur_devis_preselection";

export function MenusClient({
  categories,
  allergenes,
  plats,
  devise,
}: MenusClientProps) {
  const router = useRouter();
  const toast = useToast();
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<number | "ALL">("ALL");
  const [activeAllergene, setActiveAllergene] = useState<number | "ALL">("ALL");
  const [selectedPlat, setSelectedPlat] = useState<MenuPlatItem | null>(null);
  const [addedIds, setAddedIds] = useState<number[]>([]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return plats.filter((plat) => {
      if (activeCategory !== "ALL" && plat.categoryId !== activeCategory) {
        return false;
      }
      if (
        activeAllergene !== "ALL" &&
        !plat.allergenes.some((a) => a.id === activeAllergene)
      ) {
        return false;
      }
      if (q) {
        const hay = `${plat.nom} ${plat.description} ${plat.category.nom}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [plats, search, activeCategory, activeAllergene]);

  function addPlatToDevis(plat: MenuPlatItem) {
    try {
      const raw = window.localStorage.getItem(DEVIS_PRESELECTION_KEY);
      const current: number[] = raw ? JSON.parse(raw) : [];
      const next = Array.from(new Set([...current, plat.id]));
      window.localStorage.setItem(DEVIS_PRESELECTION_KEY, JSON.stringify(next));
      setAddedIds((prev) => Array.from(new Set([...prev, plat.id])));
      toast.success(
        `${plat.nom} ajouté à votre devis`,
        "Vous pourrez ajuster les quantités dans le simulateur.",
      );
    } catch {
      toast.info("Redirection vers le simulateur", plat.nom);
      router.push(`/devis?platId=${plat.id}`);
    }
  }

  return (
    <div className="space-y-8">
      {/* Filtres */}
      <Card className="space-y-4">
        <div className="flex flex-col md:flex-row gap-3 md:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="h-4 w-4 text-fg-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher un plat, un ingrédient..."
              className="w-full rounded-xl border border-border-strong bg-bg pl-10 pr-4 py-2.5 text-sm text-fg placeholder:text-fg-muted/70 focus:border-ambre focus:outline-none"
            />
          </div>

          <Link href="/devis">
            <Button variant="primary" size="md">
              <ShoppingBag className="h-4 w-4" />
              Ouvrir le simulateur
              {addedIds.length > 0 && (
                <span className="ml-1 rounded-full bg-blanc text-ambre px-2 py-0.5 text-[11px] font-bold">
                  {addedIds.length}
                </span>
              )}
            </Button>
          </Link>
        </div>

        {/* Catégories */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveCategory("ALL")}
            className={cn(
              "rounded-full px-3.5 py-1.5 text-xs font-semibold border transition-colors cursor-pointer",
              activeCategory === "ALL"
                ? "bg-ambre text-blanc border-ambre"
                : "bg-bg text-fg-muted border-border hover:border-ambre hover:text-fg",
            )}
          >
            Toutes catégories ({plats.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategory(cat.id)}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-xs font-semibold border transition-colors cursor-pointer",
                activeCategory === cat.id
                  ? "bg-ambre text-blanc border-ambre"
                  : "bg-bg text-fg-muted border-border hover:border-ambre hover:text-fg",
              )}
            >
              {cat.nom}
            </button>
          ))}
        </div>

        {/* Allergènes / régimes */}
        {allergenes.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border">
            <span className="text-xs font-medium text-fg-muted mr-1">
              Régime / allergène :
            </span>
            <button
              type="button"
              onClick={() => setActiveAllergene("ALL")}
              className={cn(
                "rounded-lg px-2.5 py-1 text-[11px] font-semibold border cursor-pointer transition-colors",
                activeAllergene === "ALL"
                  ? "bg-emeraude/15 text-emeraude border-emeraude/40"
                  : "bg-bg text-fg-muted border-border hover:border-emeraude",
              )}
            >
              Tous
            </button>
            {allergenes.map((all) => (
              <button
                key={all.id}
                type="button"
                onClick={() => setActiveAllergene(all.id)}
                className={cn(
                  "rounded-lg px-2.5 py-1 text-[11px] font-semibold border cursor-pointer transition-colors",
                  activeAllergene === all.id
                    ? "bg-emeraude/15 text-emeraude border-emeraude/40"
                    : "bg-bg text-fg-muted border-border hover:border-emeraude",
                )}
              >
                {all.nom}
              </button>
            ))}
          </div>
        )}
      </Card>

      {/* Grille des plats */}
      {filtered.length === 0 ? (
        <Card className="py-14 text-center space-y-3">
          <UtensilsCrossed className="h-8 w-8 text-fg-muted mx-auto" />
          <p className="text-base font-semibold text-fg">Aucun plat trouvé</p>
          <p className="text-sm text-fg-muted">
            Essayez de modifier vos filtres ou votre recherche.
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setSearch("");
              setActiveCategory("ALL");
              setActiveAllergene("ALL");
            }}
          >
            Réinitialiser les filtres
          </Button>
        </Card>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((plat) => {
            const isAdded = addedIds.includes(plat.id);
            return (
              <Card
                key={plat.id}
                interactive
                className="flex flex-col p-0 overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setSelectedPlat(plat)}
                  className="group relative h-44 w-full bg-noir cursor-pointer overflow-hidden"
                >
                  <DishImage
                    src={plat.imageUrl}
                    alt={plat.nom}
                    className="h-44 w-full"
                    iconSize="md"
                  />
                  <span className="absolute top-3 left-3 z-20 rounded-full bg-noir/80 border border-blanc/20 px-2.5 py-0.5 text-[11px] font-semibold text-blanc">
                    {plat.category.nom}
                  </span>
                  <span className="absolute bottom-3 right-3 z-20 rounded-full bg-ambre px-3 py-1 text-xs font-bold text-blanc shadow">
                    {formatMoney(plat.prixUnitaire, devise)}
                  </span>
                </button>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => setSelectedPlat(plat)}
                      className="text-left text-base font-bold text-fg hover:text-ambre transition-colors cursor-pointer"
                    >
                      {plat.nom}
                    </button>
                    <p className="text-sm text-fg-muted line-clamp-2">
                      {plat.description}
                    </p>
                    <p className="text-xs text-fg-muted">
                      {plat.uniteMesure} · min. {plat.minCommande}
                    </p>
                    {plat.allergenes.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {plat.allergenes.map((a) => (
                          <Badge key={a.id} tone="emerald">
                            {a.nom}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 pt-3 border-t border-border">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1"
                      onClick={() => setSelectedPlat(plat)}
                    >
                      Détails
                    </Button>
                    <Button
                      variant={isAdded ? "emerald" : "primary"}
                      size="sm"
                      className="flex-1"
                      onClick={() => addPlatToDevis(plat)}
                    >
                      {isAdded ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          Ajouté
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-3.5 w-3.5" />
                          Au devis
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Drawer fiche plat */}
      <Drawer
        open={Boolean(selectedPlat)}
        onClose={() => setSelectedPlat(null)}
        title={selectedPlat?.nom ?? ""}
        subtitle={selectedPlat?.category.nom}
        footer={
          selectedPlat && (
            <div className="flex flex-col sm:flex-row gap-2">
              <Button
                variant="primary"
                className="flex-1"
                onClick={() => addPlatToDevis(selectedPlat)}
              >
                <ShoppingBag className="h-4 w-4" />
                Ajouter à ma sélection de devis
              </Button>
              <Link href={`/devis?platId=${selectedPlat.id}`}>
                <Button variant="outline" className="w-full sm:w-auto">
                  Estimer
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          )
        }
      >
        {selectedPlat && (
          <div className="space-y-5">
            <DishImage
              src={selectedPlat.imageUrl}
              alt={selectedPlat.nom}
              className="rounded-2xl border border-border h-48 w-full"
              iconSize="lg"
            />

            <div className="flex items-center justify-between border-b border-border pb-4">
              <div>
                <p className="text-xs uppercase tracking-wider text-fg-muted font-semibold">
                  Tarif unitaire
                </p>
                <p className="text-2xl font-bold text-ambre">
                  {formatMoney(selectedPlat.prixUnitaire, devise)}
                </p>
              </div>
              <Badge tone="emerald">Disponible</Badge>
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-bold text-fg">Description</h3>
              <p className="text-sm text-fg-muted leading-relaxed">
                {selectedPlat.description}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-border bg-surface p-3.5">
                <p className="text-xs text-fg-muted">Unité de mesure</p>
                <p className="text-sm font-semibold text-fg mt-0.5">
                  {selectedPlat.uniteMesure}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-surface p-3.5">
                <p className="text-xs text-fg-muted">Commande minimum</p>
                <p className="text-sm font-semibold text-fg mt-0.5">
                  {selectedPlat.minCommande} unités
                </p>
              </div>
            </div>

            {selectedPlat.allergenes.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-sm font-bold text-fg">
                  Régimes & mentions allergènes
                </h3>
                <div className="flex flex-wrap gap-2">
                  {selectedPlat.allergenes.map((a) => (
                    <Badge key={a.id} tone="emerald">
                      {a.nom}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Drawer>
    </div>
  );
}
