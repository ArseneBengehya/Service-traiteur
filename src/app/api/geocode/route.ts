import { searchLocations } from "@/lib/geocode";
import { handleApiError, ok } from "@/lib/http";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

export async function GET(request: Request) {
  try {
    const ip = getClientIp(request);
    const rate = checkRateLimit(`geocode:${ip}`, 40, 60 * 1000);
    if (!rate.allowed) {
      return ok({ results: [] }, 200);
    }

    const url = new URL(request.url);
    const q = url.searchParams.get("q")?.trim() ?? "";
    if (q.length < 2) {
      return ok({ results: [] });
    }

    const results = await searchLocations(q);
    return ok({ results });
  } catch (error) {
    return handleApiError(error);
  }
}
