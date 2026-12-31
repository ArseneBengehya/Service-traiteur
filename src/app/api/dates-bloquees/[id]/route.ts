import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { handleApiError, ok, parsePositiveIntId } from "@/lib/http";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin();
    const { id: rawId } = await context.params;
    const id = parsePositiveIntId(rawId);

    await prisma.dateBloquee.delete({ where: { id } });
    return ok({ deleted: true, id });
  } catch (error) {
    return handleApiError(error);
  }
}
