import { clearSessionCookie } from "@/lib/auth";
import { handleApiError, ok } from "@/lib/http";

export async function POST() {
  try {
    await clearSessionCookie();
    return ok({ message: "Déconnexion réussie." });
  } catch (error) {
    return handleApiError(error);
  }
}
