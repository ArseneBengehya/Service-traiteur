import { prisma } from "@/lib/prisma";
import { getSession, requireAdmin } from "@/lib/auth";
import { handleApiError, ok, parseJsonBody } from "@/lib/http";
import { optionServiceCreateSchema } from "@/lib/validators/parametres";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const includeInactive = url.searchParams.get("includeInactive") === "true";
    const session = includeInactive ? await getSession() : null;
    const canSeeAll =
      includeInactive &&
      session &&
      (session.role === "ADMIN" || session.role === "SUPER_ADMIN" || session.role === "MEMBRE");

    const services = await prisma.optionService.findMany({
      where: canSeeAll ? undefined : { estActif: true },
      orderBy: [{ categorieService: "asc" }, { nom: "asc" }],
    });

    return ok({
      services: services.map((s) => ({
        ...s,
        prix: Number(s.prix),
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin();
    const body = await parseJsonBody(request);
    const data = optionServiceCreateSchema.parse(body);

    const created = await prisma.optionService.create({
      data,
    });

    return ok({ service: { ...created, prix: Number(created.prix) } }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
