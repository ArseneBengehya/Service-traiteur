import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { handleApiError, ok, parseJsonBody, parsePositiveIntId } from "@/lib/http";
import { formulePlatUpdateSchema } from "@/lib/validators/parametres";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireAdmin();
    const { id: rawId } = await context.params;
    const id = parsePositiveIntId(rawId);
    const body = await parseJsonBody(request);
    const data = formulePlatUpdateSchema.parse(body);

    const updated = await prisma.formulePlat.update({
      where: { id },
      data,
    });

    await logAudit({
      actor: session,
      action: "FORMULE_UPDATE",
      entity: "FormulePlat",
      entityId: updated.id,
      details: `Mise à jour formule ${updated.nom} (${Number(updated.prixParPlat)}, max ${updated.maxNourritures}).`,
    });

    return ok({
      formule: { ...updated, prixParPlat: Number(updated.prixParPlat) },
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

    await prisma.formulePlat.delete({ where: { id } });

    await logAudit({
      actor: session,
      action: "FORMULE_DELETE",
      entity: "FormulePlat",
      entityId: id,
      details: `Suppression formule #${id}.`,
    });

    return ok({ deleted: true, id });
  } catch (error) {
    return handleApiError(error);
  }
}
