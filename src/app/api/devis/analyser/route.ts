import { prisma } from "@/lib/prisma";
import { analyseDemandeAvecIA } from "@/lib/ai";
import { getPublicParametres } from "@/lib/parametres";
import { handleApiError, HttpError, ok, parseJsonBody } from "@/lib/http";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { devisAnalyseIaSchema } from "@/lib/validators/operations";

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rate = checkRateLimit(`ai-analyse:${ip}`, 25, 5 * 60 * 1000);
    if (!rate.allowed) {
      throw new HttpError(
        429,
        `Trop d'analyses IA en peu de temps. Réessayez dans ${rate.retryAfterSeconds}s.`,
      );
    }

    const body = await parseJsonBody(request);
    const data = devisAnalyseIaSchema.parse(body);

    const [parametres, formulesRows] = await Promise.all([
      getPublicParametres(),
      prisma.formulePlat.findMany({
        where: { estActive: true },
        orderBy: { prixParPlat: "asc" },
      }),
    ]);

    const formules = formulesRows.map((f) => ({
      id: f.id,
      nom: f.nom,
      prixParPlat: Number(f.prixParPlat),
      maxNourritures: f.maxNourritures,
      description: f.description,
      elementsSuggere: f.elementsSuggere,
    }));

    const analysis = await analyseDemandeAvecIA({
      texte: data.texte,
      formulePlatId: data.formulePlatId,
      prixParPlat: data.prixParPlat,
      nombreInvites: data.nombreInvites,
      lieuEvenement: data.lieuEvenement,
      clientName: data.clientName,
      formules,
      devise: parametres.devisePrincipale,
    });

    return ok({ analysis, devise: parametres.devisePrincipale });
  } catch (error) {
    return handleApiError(error);
  }
}
