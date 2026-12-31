import { prisma } from "@/lib/prisma";
import { requireAdmin, requireTeamMember } from "@/lib/auth";
import { handleApiError, HttpError, ok, parseJsonBody, parsePositiveIntId } from "@/lib/http";
import { messageChatPatchSchema } from "@/lib/validators/operations";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    // Épingler / désépingler : ADMIN et SUPER_ADMIN uniquement
    await requireAdmin();
    const { id: rawId } = await context.params;
    const id = parsePositiveIntId(rawId);
    const body = await parseJsonBody(request);
    const data = messageChatPatchSchema.parse(body);

    const updated = await prisma.messageChat.update({
      where: { id },
      data: { estEpingle: data.estEpingle },
      include: {
        auteur: {
          select: {
            id: true,
            nom: true,
            prenom: true,
            role: true,
            posteGroupe: true,
            avatarUrl: true,
          },
        },
      },
    });

    return ok({ message: updated });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireTeamMember();
    const { id: rawId } = await context.params;
    const id = parsePositiveIntId(rawId);

    const existing = await prisma.messageChat.findUnique({
      where: { id },
      select: { id: true, auteurId: true },
    });
    if (!existing) throw new HttpError(404, "Message introuvable.");

    const isModerator = session.role === "ADMIN" || session.role === "SUPER_ADMIN";
    if (existing.auteurId !== session.id && !isModerator) {
      throw new HttpError(403, "Vous ne pouvez supprimer que vos propres messages.");
    }

    await prisma.messageChat.delete({ where: { id } });
    return ok({ deleted: true, id });
  } catch (error) {
    return handleApiError(error);
  }
}
