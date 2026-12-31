import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { handleApiError, ok, parseJsonBody } from "@/lib/http";
import { allergeneCreateSchema } from "@/lib/validators/parametres";

export async function GET() {
  try {
    const allergenes = await prisma.allergene.findMany({
      orderBy: { nom: "asc" },
    });
    return ok({ allergenes });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin();
    const body = await parseJsonBody(request);
    const data = allergeneCreateSchema.parse(body);

    const created = await prisma.allergene.create({ data });
    return ok({ allergene: created }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
