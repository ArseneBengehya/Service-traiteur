import { prisma } from "@/lib/prisma";
import { hashPassword, requireAdmin } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { handleApiError, HttpError, ok, parseJsonBody, parsePositiveIntId } from "@/lib/http";
import { userUpdateByAdminSchema } from "@/lib/validators/operations";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireAdmin();
    const { id: rawId } = await context.params;
    const id = parsePositiveIntId(rawId);
    const body = await parseJsonBody(request);
    const data = userUpdateByAdminSchema.parse(body);

    const target = await prisma.user.findUnique({
      where: { id },
      select: { id: true, role: true, estActif: true },
    });
    if (!target) throw new HttpError(404, "Utilisateur introuvable.");

    // Hiérarchie stricte pour ADMIN
    if (session.role === "ADMIN") {
      if (target.role === "SUPER_ADMIN" || target.role === "ADMIN") {
        throw new HttpError(
          403,
          "Un administrateur ne peut pas modifier un compte ADMIN ou SUPER_ADMIN.",
        );
      }
      if (data.role !== undefined && data.role !== target.role) {
        throw new HttpError(
          403,
          "Seul le SUPER_ADMIN peut modifier le rôle d'un utilisateur.",
        );
      }
    }

    // Protéger le dernier SUPER_ADMIN actif
    const isDemotingOrDisablingSuperAdmin =
      target.role === "SUPER_ADMIN" &&
      ((data.role !== undefined && data.role !== "SUPER_ADMIN") ||
        data.estActif === false);

    if (isDemotingOrDisablingSuperAdmin) {
      const otherActiveSuperAdmins = await prisma.user.count({
        where: {
          role: "SUPER_ADMIN",
          estActif: true,
          id: { not: target.id },
        },
      });
      if (otherActiveSuperAdmins === 0) {
        throw new HttpError(
          400,
          "Action refusée : le système doit toujours conserver au moins un SUPER_ADMIN actif.",
        );
      }
    }

    const updateData: Record<string, unknown> = {};
    if (data.nom !== undefined) updateData.nom = data.nom;
    if (data.prenom !== undefined) updateData.prenom = data.prenom;
    if (data.telephone !== undefined) updateData.telephone = data.telephone;
    if (data.posteGroupe !== undefined) updateData.posteGroupe = data.posteGroupe || null;
    if (data.entreprise !== undefined) updateData.entreprise = data.entreprise || null;
    if (data.estActif !== undefined) updateData.estActif = data.estActif;
    if (data.role !== undefined && session.role === "SUPER_ADMIN") {
      updateData.role = data.role;
    }
    if (data.newPassword) {
      updateData.passwordHash = await hashPassword(data.newPassword);
    }

    const updated = await prisma.user.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        nom: true,
        prenom: true,
        email: true,
        telephone: true,
        role: true,
        posteGroupe: true,
        entreprise: true,
        avatarUrl: true,
        estActif: true,
        updatedAt: true,
      },
    });

    await logAudit({
      actor: session,
      action: data.newPassword ? "USER_PASSWORD_RESET" : "USER_UPDATE",
      entity: "User",
      entityId: updated.id,
      details: `Mise à jour de ${updated.email} (rôle: ${updated.role}, actif: ${updated.estActif}${data.newPassword ? ", mot de passe réinitialisé" : ""}).`,
    });

    return ok({ user: updated });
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

    const target = await prisma.user.findUnique({
      where: { id },
      select: { id: true, role: true },
    });
    if (!target) throw new HttpError(404, "Utilisateur introuvable.");

    if (session.role === "ADMIN" && target.role !== "MEMBRE") {
      throw new HttpError(
        403,
        "Un administrateur ne peut supprimer que des comptes MEMBRE.",
      );
    }
    if (target.id === session.id) {
      throw new HttpError(400, "Vous ne pouvez pas supprimer votre propre compte.");
    }
    if (target.role === "SUPER_ADMIN") {
      const others = await prisma.user.count({
        where: { role: "SUPER_ADMIN", estActif: true, id: { not: target.id } },
      });
      if (others === 0) {
        throw new HttpError(
          400,
          "Impossible de supprimer le dernier SUPER_ADMIN actif.",
        );
      }
    }

    await prisma.user.delete({ where: { id } });

    await logAudit({
      actor: session,
      action: "USER_DELETE",
      entity: "User",
      entityId: id,
      details: `Suppression du compte #${id} (ancien rôle: ${target.role}).`,
    });

    return ok({ deleted: true, id });
  } catch (error) {
    return handleApiError(error);
  }
}
