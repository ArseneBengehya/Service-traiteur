import { CalendarDays, MapPin, Sparkles, Users } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { LocationMapCard } from "@/components/client/LocationMapCard";
import { formatDateFr } from "@/lib/format";
import { STATUT_PRODUCTION_LABELS, STATUT_PRODUCTION_TONE } from "@/types";

export const dynamic = "force-dynamic";

export default async function MembrePlanningPage() {
  const commandes = await prisma.commande.findMany({
    where: { statutProduction: { not: "ANNULE" } },
    include: {
      devis: {
        select: {
          typeEvenement: true,
          dateEvenement: true,
          heureLivraison: true,
          lieuEvenement: true,
          adresseNormalisee: true,
          latitude: true,
          longitude: true,
          nombreInvites: true,
          modeCreation: true,
          elementsDemandes: true,
          fruitsDemandes: true,
          notesClient: true,
          lignes: {
            include: { plat: { select: { nom: true, uniteMesure: true } } },
          },
          options: {
            include: { option: { select: { nom: true } } },
          },
        },
      },
    },
    orderBy: { devis: { dateEvenement: "asc" } },
  });

  return (
    <div className="space-y-4">
      {commandes.length === 0 ? (
        <Card className="py-12 text-center text-sm text-fg-muted">
          Aucune commande planifiée pour le moment.
        </Card>
      ) : (
        commandes.map((c) => (
          <Card key={c.id} className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold text-fg">{c.reference}</span>
                <Badge tone={STATUT_PRODUCTION_TONE[c.statutProduction]}>
                  {STATUT_PRODUCTION_LABELS[c.statutProduction]}
                </Badge>
                <Badge tone="neutral">{c.devis.typeEvenement}</Badge>
                {c.devis.modeCreation === "SUR_MESURE_IA" && (
                  <Badge tone="amber">
                    <Sparkles className="h-3 w-3" />
                    Sur mesure
                  </Badge>
                )}
              </div>
              <span className="flex items-center gap-1.5 text-sm font-semibold text-ambre">
                <CalendarDays className="h-4 w-4" />
                {formatDateFr(c.devis.dateEvenement)} à {c.devis.heureLivraison}
              </span>
            </div>

            <div className="flex flex-wrap gap-4 text-xs text-fg-muted">
              <span className="flex items-center gap-1">
                <Users className="h-3.5 w-3.5 text-ambre" />
                {c.devis.nombreInvites} invités / plats
              </span>
              <span className="flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-ambre" />
                {c.devis.adresseNormalisee || c.devis.lieuEvenement}
              </span>
            </div>

            <LocationMapCard
              lieu={c.devis.lieuEvenement}
              adresseNormalisee={c.devis.adresseNormalisee}
              latitude={c.devis.latitude}
              longitude={c.devis.longitude}
              heightClass="h-44"
              compact
            />

            <div className="grid gap-3 md:grid-cols-2 pt-2 border-t border-border">
              <div className="space-y-1.5">
                <p className="text-xs font-bold uppercase text-fg-muted">Plats à préparer</p>
                {c.devis.modeCreation === "SUR_MESURE_IA" &&
                (c.devis.elementsDemandes.length > 0 || c.devis.fruitsDemandes.length > 0) ? (
                  <div className="space-y-2">
                    <p className="text-sm font-semibold text-fg">
                      {c.devis.nombreInvites}× menu composé :
                    </p>
                    {c.devis.elementsDemandes.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {c.devis.elementsDemandes.map((el) => (
                          <Badge key={el} tone="neutral">{el}</Badge>
                        ))}
                      </div>
                    )}
                    {c.devis.fruitsDemandes.length > 0 && (
                      <div className="space-y-1 pt-1">
                        <p className="text-[11px] font-bold uppercase text-emeraude">Fruits</p>
                        <div className="flex flex-wrap gap-1.5">
                          {c.devis.fruitsDemandes.map((fruit) => (
                            <Badge key={fruit} tone="emerald">{fruit}</Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  c.devis.lignes.map((l) => (
                    <p key={l.id} className="text-sm text-fg">
                      <strong>{l.quantite}×</strong> {l.plat.nom}{" "}
                      <span className="text-xs text-fg-muted">({l.plat.uniteMesure})</span>
                    </p>
                  ))
                )}
              </div>
              <div className="space-y-1.5">
                <p className="text-xs font-bold uppercase text-fg-muted">Options logistiques</p>
                {c.devis.options.length === 0 ? (
                  <p className="text-xs text-fg-muted">Aucune option</p>
                ) : (
                  c.devis.options.map((o) => (
                    <p key={o.id} className="text-sm text-fg">
                      <strong>{o.quantite}×</strong> {o.option.nom}
                    </p>
                  ))
                )}
              </div>
            </div>
          </Card>
        ))
      )}
    </div>
  );
}
