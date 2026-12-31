import { prisma } from "@/lib/prisma";
import { getSession, requireAdmin } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { handleApiError, ok, parseJsonBody } from "@/lib/http";
import { formulePlatCreateSchema } from "@/lib/validators/parametres";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const includeInactive = url.searchParams.get("includeInactive") === "true";
    const session = includeInactive ? await getSession() : null;
    const canSeeAll =
      includeInactive &&
      session &&
      (session.role === "ADMIN" || session.role === "SUPER_ADMIN" || session.role === "MEMBRE");

    const formules = await prisma.formulePlat.findMany({
      where: canSeeAll ? undefined : { estActive: true },
      orderBy: [{ prixParPlat: "asc" }, { nom: "asc" }],
    });

    return ok({
      formules: formules.map((f) => ({
        ...f,
        prixParPlat: Number(f.prixParPlat),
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
    const data = formulePlatCreateSchema.parse(body);

    const created = await prisma.formulePlat.create({ data });

    await logAudit({
      actor: session,
      action: "FORMULE_CREATE",
      entity: "FormulePlat",
      entityId: created.id,
      details: `Création formule ${created.nom} (${Number(created.prixParPlat)}, max ${created.maxNourritures} nourritures).`,
    });

    return ok(
      { formule: { ...created, prixParPlat: Number(created.prixParPlat) } },
      201,
    );
  } catch (error) {
    return handleApiError(error);
  }
}
