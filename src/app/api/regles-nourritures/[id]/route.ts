import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { handleApiError, ok, parseJsonBody, parsePositiveIntId } from "@/lib/http";
import { regleNourritureUpdateSchema } from "@/lib/validators/parametres";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireAdmin();
    const { id: rawId } = await context.params;
    const id = parsePositiveIntId(rawId);
    const body = await parseJsonBody(request);
    const data = regleNourritureUpdateSchema.parse(body);

    const updated = await prisma.regleNourriture.update({
      where: { id },
      data,
    });

    await logAudit({
      actor: session,
      action: "REGLE_NOURRITURE_UPDATE",
      entity: "RegleNourriture",
      entityId: updated.id,
      details: `Mise à jour règle « ${updated.nom} » (min ${Number(updated.prixMinPlat)}).`,
    });

    return ok({
      regle: { ...updated, prixMinPlat: Number(updated.prixMinPlat) },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireAdmin();
    const { id: rawId } = await context.params;
    const id = parsePositiveIntId(rawId);

    await prisma.regleNourriture.delete({ where: { id } });

    await logAudit({
      actor: session,
      action: "REGLE_NOURRITURE_DELETE",
      entity: "RegleNourriture",
      entityId: id,
      details: `Suppression règle nourriture #${id}.`,
    });

    return ok({ deleted: true, id });
  } catch (error) {
    return handleApiError(error);
  }
}
