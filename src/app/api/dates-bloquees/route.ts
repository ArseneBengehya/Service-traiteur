import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { handleApiError, ok, parseJsonBody } from "@/lib/http";
import { normalizeDateUtcMidnight } from "@/lib/format";
import { dateBloqueeCreateSchema } from "@/lib/validators/parametres";

export async function GET() {
  try {
    const dates = await prisma.dateBloquee.findMany({
      orderBy: { date: "asc" },
    });
    return ok({ dates });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin();
    const body = await parseJsonBody(request);
    const data = dateBloqueeCreateSchema.parse(body);

    const normalizedDate = normalizeDateUtcMidnight(data.date);
    const created = await prisma.dateBloquee.create({
      data: {
        date: normalizedDate,
        motif: data.motif,
      },
    });
    return ok({ date: created }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
