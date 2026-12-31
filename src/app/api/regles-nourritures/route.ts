import { prisma } from "@/lib/prisma";
import { getSession, requireAdmin } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { handleApiError, ok, parseJsonBody } from "@/lib/http";
import { regleNourritureCreateSchema } from "@/lib/validators/parametres";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const includeInactive = url.searchParams.get("includeInactive") === "true";
    const session = includeInactive ? await getSession() : null;
    const canSeeAll =
      includeInactive &&
      session &&
      (session.role === "ADMIN" || session.role === "SUPER_ADMIN" || session.role === "MEMBRE");

    const regles = await prisma.regleNourriture.findMany({
      where: canSeeAll ? undefined : { estActive: true },
      orderBy: [{ prixMinPlat: "asc" }, { nom: "asc" }],
    });

    return ok({
      regles: regles.map((r) => ({
        ...r,
        prixMinPlat: Number(r.prixMinPlat),
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const session = await requireAdmin();
    const body = await parseJsonBody(request);
    const data = regleNourritureCreateSchema.parse(body);

    const created = await prisma.regleNourriture.create({ data });

    await logAudit({
      actor: session,
      action: "REGLE_NOURRITURE_CREATE",
      entity: "RegleNourriture",
      entityId: created.id,
      details: `Règle nourriture « ${created.nom} » : plat min ${Number(created.prixMinPlat)}.`,
    });

    return ok(
      { regle: { ...created, prixMinPlat: Number(created.prixMinPlat) } },
      201,
    );
  } catch (error) {
    return handleApiError(error);
  }
}
