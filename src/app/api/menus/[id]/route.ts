import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { handleApiError, HttpError, ok, parseJsonBody, parsePositiveIntId } from "@/lib/http";
import { platUpdateSchema } from "@/lib/validators/parametres";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id: rawId } = await context.params;
    const id = parsePositiveIntId(rawId);

    const plat = await prisma.plat.findUnique({
      where: { id },
      include: {
        category: { select: { id: true, nom: true, estActive: true, ordreAffichage: true } },
        allergenes: { select: { id: true, nom: true } },
      },
    });

    if (!plat) throw new HttpError(404, "Plat introuvable.");
    return ok({ plat: { ...plat, prixUnitaire: Number(plat.prixUnitaire) } });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin();
    const { id: rawId } = await context.params;
    const id = parsePositiveIntId(rawId);
    const body = await parseJsonBody(request);
    const data = platUpdateSchema.parse(body);

    const { allergeneIds, ...rest } = data;

    const updated = await prisma.plat.update({
      where: { id },
      data: {
        ...rest,
        ...(allergeneIds !== undefined
          ? { allergenes: { set: allergeneIds.map((aId) => ({ id: aId })) } }
          : {}),
      },
      include: {
        category: { select: { id: true, nom: true, estActive: true, ordreAffichage: true } },
        allergenes: { select: { id: true, nom: true } },
      },
    });

    return ok({ plat: { ...updated, prixUnitaire: Number(updated.prixUnitaire) } });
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

    await prisma.plat.delete({ where: { id } });
    return ok({ deleted: true, id });
  } catch (error) {
    return handleApiError(error);
  }
}
