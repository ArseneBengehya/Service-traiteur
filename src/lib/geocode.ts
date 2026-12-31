export interface GeocodeResult {
  displayName: string;
  latitude: number;
  longitude: number;
}

export async function searchLocations(query: string): Promise<GeocodeResult[]> {
  const clean = query.trim();
  if (clean.length < 2) return [];

  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("q", clean);
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("limit", "5");
  url.searchParams.set("addressdetails", "1");
  url.searchParams.set("accept-language", "fr");

  const response = await fetch(url.toString(), {
    headers: {
      "User-Agent": "TraiteurEvenementielApp/1.0 (contact@traiteur.local)",
    },
    signal: AbortSignal.timeout(8000),
  });

  if (!response.ok) {
    return [];
  }

  const raw = (await response.json()) as Array<{
    display_name?: string;
    lat?: string;
    lon?: string;
  }>;

  return raw
    .map((item) => {
      const latitude = Number.parseFloat(item.lat ?? "");
      const longitude = Number.parseFloat(item.lon ?? "");
      if (
        !item.display_name ||
        !Number.isFinite(latitude) ||
        !Number.isFinite(longitude)
      ) {
        return null;
      }
      return {
        displayName: item.display_name,
        latitude,
        longitude,
      };
    })
    .filter((item): item is GeocodeResult => item !== null);
}

export function buildOsmEmbedUrl(latitude: number, longitude: number): string {
  const deltaLat = 0.008;
  const deltaLon = 0.012;
  const minLon = (longitude - deltaLon).toFixed(6);
  const minLat = (latitude - deltaLat).toFixed(6);
  const maxLon = (longitude + deltaLon).toFixed(6);
  const maxLat = (latitude + deltaLat).toFixed(6);
  return `https://www.openstreetmap.org/export/embed.html?bbox=${minLon}%2C${minLat}%2C${maxLon}%2C${maxLat}&layer=mapnik&marker=${latitude.toFixed(6)}%2C${longitude.toFixed(6)}`;
}

export function buildGoogleMapsUrl(
  latitude?: number | null,
  longitude?: number | null,
  address?: string | null,
): string {
  if (
    typeof latitude === "number" &&
    typeof longitude === "number" &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude)
  ) {
    return `https://www.google.com/maps/search/?api=1&query=${latitude.toFixed(6)},${longitude.toFixed(6)}`;
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address ?? "")}`;
}
