import { prisma } from "@/lib/prisma";
import { getSession, requireAdmin } from "@/lib/auth";
import { handleApiError, ok, parseJsonBody } from "@/lib/http";
import { categoryCreateSchema } from "@/lib/validators/parametres";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const includeInactive = url.searchParams.get("includeInactive") === "true";
    const session = includeInactive ? await getSession() : null;
    const canSeeAll =
      includeInactive &&
      session &&
      (session.role === "ADMIN" || session.role === "SUPER_ADMIN" || session.role === "MEMBRE");

    const categories = await prisma.category.findMany({
      where: canSeeAll ? undefined : { estActive: true },
      orderBy: [{ ordreAffichage: "asc" }, { nom: "asc" }],
      include: { _count: { select: { plats: true } } },
    });

    return ok({ categories });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin();
    const body = await parseJsonBody(request);
    const data = categoryCreateSchema.parse(body);

    const created = await prisma.category.create({ data });
    return ok({ category: created }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
