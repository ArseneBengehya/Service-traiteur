import { prisma } from "@/lib/prisma";
import {
  getSession,
  hashPassword,
  requireAuth,
  setSessionCookie,
  verifyPassword,
} from "@/lib/auth";
import { handleApiError, HttpError, ok, parseJsonBody } from "@/lib/http";
import { updateProfileSchema } from "@/lib/validators/auth";

export async function GET() {
  try {
    const user = await getSession();
    return ok({ user });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await requireAuth();
    const body = await parseJsonBody(request);
    const data = updateProfileSchema.parse(body);

    const updateData: {
      nom?: string;
      prenom?: string;
      telephone?: string;
      entreprise?: string | null;
      avatarUrl?: string | null;
      passwordHash?: string;
    } = {};

    if (data.nom !== undefined) updateData.nom = data.nom;
    if (data.prenom !== undefined) updateData.prenom = data.prenom;
    if (data.telephone !== undefined) updateData.telephone = data.telephone;
    if (data.avatarUrl !== undefined) {
      updateData.avatarUrl = data.avatarUrl ? data.avatarUrl : null;
    }
    if (data.entreprise !== undefined && session.role === "CLIENT") {
      updateData.entreprise = data.entreprise ? data.entreprise : null;
    }

    if (data.newPassword) {
      if (!data.currentPassword) {
        throw new HttpError(
          400,
          "Le mot de passe actuel est requis pour définir un nouveau mot de passe.",
        );
      }
      const existing = await prisma.user.findUnique({
        where: { id: session.id },
        select: { passwordHash: true },
      });
      if (!existing) {
        throw new HttpError(404, "Utilisateur introuvable.");
      }
      const matches = await verifyPassword(data.currentPassword, existing.passwordHash);
      if (!matches) {
        throw new HttpError(400, "Le mot de passe actuel est incorrect.");
      }
      updateData.passwordHash = await hashPassword(data.newPassword);
    }

    const updated = await prisma.user.update({
      where: { id: session.id },
      data: updateData,
      select: {
        id: true,
        email: true,
        nom: true,
        prenom: true,
        telephone: true,
        role: true,
        posteGroupe: true,
        entreprise: true,
        avatarUrl: true,
      },
    });

    await setSessionCookie({
      id: updated.id,
      email: updated.email,
      role: updated.role,
      nom: updated.nom,
      prenom: updated.prenom,
    });

    return ok({ user: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
