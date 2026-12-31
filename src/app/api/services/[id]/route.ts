import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { handleApiError, ok, parseJsonBody, parsePositiveIntId } from "@/lib/http";
import { optionServiceUpdateSchema } from "@/lib/validators/parametres";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin();
    const { id: rawId } = await context.params;
    const id = parsePositiveIntId(rawId);
    const body = await parseJsonBody(request);
    const data = optionServiceUpdateSchema.parse(body);

    const updated = await prisma.optionService.update({
      where: { id },
      data,
    });

    return ok({ service: { ...updated, prix: Number(updated.prix) } });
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

    await prisma.optionService.delete({ where: { id } });
    return ok({ deleted: true, id });
  } catch (error) {
    return handleApiError(error);
  }
}
