"use client";

import { ExternalLink, MapPin } from "lucide-react";
import { buildGoogleMapsUrl, buildOsmEmbedUrl } from "@/lib/geocode";
import { cn } from "@/lib/format";

interface LocationMapCardProps {
  lieu: string;
  adresseNormalisee?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  heightClass?: string;
  compact?: boolean;
  className?: string;
}

export function LocationMapCard({
  lieu,
  adresseNormalisee,
  latitude,
  longitude,
  heightClass = "h-48",
  compact = false,
  className,
}: LocationMapCardProps) {
  const hasCoords =
    typeof latitude === "number" &&
    typeof longitude === "number" &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude);

  const displayAddress = adresseNormalisee || lieu;
  const gmapsUrl = buildGoogleMapsUrl(latitude, longitude, displayAddress);

  return (
    <div
      className={cn(
        "rounded-xl border border-border bg-bg overflow-hidden",
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 border-b border-border bg-surface">
        <div className="flex items-start gap-2 min-w-0">
          <MapPin className="h-4 w-4 text-ambre shrink-0 mt-0.5" />
          <div className="min-w-0">
            <p className="text-xs font-semibold text-fg truncate">
              {displayAddress || "Lieu non précisé"}
            </p>
            {hasCoords && !compact && (
              <p className="text-[11px] text-fg-muted">
                GPS : {latitude!.toFixed(5)}, {longitude!.toFixed(5)}
              </p>
            )}
          </div>
        </div>

        <a
          href={gmapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 rounded-lg border border-ambre/40 bg-ambre/10 px-2.5 py-1 text-[11px] font-semibold text-ambre hover:bg-ambre hover:text-blanc transition-colors shrink-0"
        >
          <ExternalLink className="h-3 w-3" />
          Ouvrir sur la carte
        </a>
      </div>

      {hasCoords ? (
        <iframe
          title={`Carte du lieu : ${displayAddress}`}
          src={buildOsmEmbedUrl(latitude!, longitude!)}
          loading="lazy"
          className={cn("w-full border-0 bg-surface", heightClass)}
        />
      ) : (
        <div className="px-3 py-3 text-xs text-fg-muted flex items-center justify-between gap-2">
          <span>
            Coordonnées GPS non encore confirmées — cliquez sur « Ouvrir sur la carte » pour rechercher l&apos;adresse.
          </span>
        </div>
      )}
    </div>
  );
}
