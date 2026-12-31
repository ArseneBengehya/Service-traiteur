"use client";

import { useState } from "react";
import { CalendarDays, MapPin, Users, Utensils } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { cn } from "@/lib/format";

interface Realisation {
  id: number;
  titre: string;
  categorie: "Mariage" | "Séminaire" | "Cocktail" | "Anniversaire";
  invites: number;
  lieu: string;
  dateLabel: string;
  description: string;
  menuPoints: string[];
}

const REALISATIONS: Realisation[] = [
  {
    id: 1,
    titre: "Réception Royale de Mariage",
    categorie: "Mariage",
    invites: 220,
    lieu: "Abidjan, Cocody",
    dateLabel: "Février 2026",
    description:
      "Buffet gastronomique en 4 temps avec ateliers chauds, service à l'assiette VIP et brigade de 10 serveurs.",
    menuPoints: ["Attiéké royal & légumes grillés", "Poulet yassa revisité", "Salade de fruits exotiques"],
  },
  {
    id: 2,
    titre: "Séminaire Annuel Atelier Horizon",
    categorie: "Séminaire",
    invites: 90,
    lieu: "Plateau, Abidjan",
    dateLabel: "Janvier 2026",
    description:
      "Organisation complète de la pause déjeuner, fontaines de jus naturels maison et mise en place fluide en moins de 45 minutes.",
    menuPoints: ["Plateaux salés équilibrés", "Poulet yassa & riz parfumé", "Fontaine bissap & gingembre"],
  },
  {
    id: 3,
    titre: "Cocktail Inauguration Galerie",
    categorie: "Cocktail",
    invites: 140,
    lieu: "Zone 4, Marcory",
    dateLabel: "Décembre 2025",
    description:
      "Cocktail dînatoire élégant avec pièces salées mer & terre, verrines de saison et décoration nappage ambre & noir.",
    menuPoints: ["Plateaux cocktail mer & terre", "Brochettes épicées", "Rafraîchissements maison"],
  },
  {
    id: 4,
    titre: "Dîner d'Anniversaire Privé",
    categorie: "Anniversaire",
    invites: 60,
    lieu: "Riviera Golf",
    dateLabel: "Novembre 2025",
    description:
      "Chef sur place pour les finitions en direct, vaisselle complète fournie et ambiance conviviale autour de mets faits maison.",
    menuPoints: ["Entrées fraîches à partager", "Plats chauds en cocotte", "Buffet sucré tropical"],
  },
];

const FILTERS = ["Tous", "Mariage", "Séminaire", "Cocktail", "Anniversaire"] as const;

export function GallerySection() {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("Tous");
  const [selected, setSelected] = useState<Realisation | null>(null);

  const visible =
    filter === "Tous"
      ? REALISATIONS
      : REALISATIONS.filter((r) => r.categorie === filter);

  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <Badge tone="amber" className="mb-3">
            Réalisations
          </Badge>
          <h2 className="text-2xl sm:text-3xl font-bold text-fg tracking-tight">
            Nos événements récents
          </h2>
          <p className="mt-1.5 text-sm text-fg-muted max-w-xl">
            Découvrez comment notre collectif accompagne mariages, séminaires et réceptions privées.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {FILTERS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setFilter(item)}
              className={cn(
                "rounded-full px-4 py-1.5 text-xs font-semibold border transition-colors cursor-pointer",
                filter === item
                  ? "bg-ambre text-blanc border-ambre"
                  : "bg-surface text-fg-muted border-border hover:border-ambre hover:text-fg",
              )}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {visible.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setSelected(item)}
            className="group text-left rounded-2xl border border-border bg-surface overflow-hidden hover:border-ambre/60 transition-all cursor-pointer flex flex-col"
          >
            <div className="relative h-40 w-full bg-noir flex items-center justify-center overflow-hidden">
              <div className="absolute inset-0 bg-ambre/20 group-hover:bg-ambre/30 transition-colors" />
              <div className="relative z-10 text-center px-4">
                <Utensils className="h-8 w-8 text-ambre mx-auto mb-2" />
                <p className="text-xs font-semibold uppercase tracking-widest text-blanc/90">
                  {item.categorie}
                </p>
              </div>
              <span className="absolute top-3 right-3 rounded-full bg-noir/80 border border-blanc/20 px-2.5 py-0.5 text-[11px] font-semibold text-blanc">
                {item.invites} invités
              </span>
            </div>

            <div className="p-4 flex-1 flex flex-col justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-fg group-hover:text-ambre transition-colors">
                  {item.titre}
                </h3>
                <p className="mt-1 text-xs text-fg-muted line-clamp-2">
                  {item.description}
                </p>
              </div>
              <div className="flex items-center justify-between text-[11px] text-fg-muted pt-2 border-t border-border">
                <span className="flex items-center gap-1 truncate">
                  <MapPin className="h-3 w-3 text-ambre shrink-0" />
                  {item.lieu}
                </span>
                <span>{item.dateLabel}</span>
              </div>
            </div>
          </button>
        ))}
      </div>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.titre ?? ""}
        subtitle={selected?.categorie}
      >
        {selected && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-xl border border-border bg-surface p-3 text-center">
                <Users className="h-4 w-4 text-ambre mx-auto mb-1" />
                <p className="text-xs font-bold text-fg">{selected.invites} invités</p>
              </div>
              <div className="rounded-xl border border-border bg-surface p-3 text-center">
                <MapPin className="h-4 w-4 text-ambre mx-auto mb-1" />
                <p className="text-xs font-bold text-fg">{selected.lieu}</p>
              </div>
              <div className="rounded-xl border border-border bg-surface p-3 text-center">
                <CalendarDays className="h-4 w-4 text-ambre mx-auto mb-1" />
                <p className="text-xs font-bold text-fg">{selected.dateLabel}</p>
              </div>
            </div>

            <p className="text-sm text-fg-muted leading-relaxed">
              {selected.description}
            </p>

            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-fg mb-2">
                Menu servi
              </h4>
              <ul className="space-y-1.5">
                {selected.menuPoints.map((pt) => (
                  <li
                    key={pt}
                    className="flex items-center gap-2 text-sm text-fg rounded-lg bg-surface px-3 py-2 border border-border"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-emeraude shrink-0" />
                    {pt}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </Modal>
    </section>
  );
}
