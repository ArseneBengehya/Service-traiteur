import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { handleApiError, ok, parseJsonBody, parsePositiveIntId } from "@/lib/http";
import { categoryUpdateSchema } from "@/lib/validators/parametres";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin();
    const { id: rawId } = await context.params;
    const id = parsePositiveIntId(rawId);
    const body = await parseJsonBody(request);
    const data = categoryUpdateSchema.parse(body);

    const updated = await prisma.category.update({
      where: { id },
      data,
    });
    return ok({ category: updated });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin();
    const { id: rawId } = await context.params;
    const id = parsePositiveIntId(rawId);

    await prisma.category.delete({ where: { id } });
    return ok({ deleted: true, id });
  } catch (error) {
    return handleApiError(error);
  }
}
