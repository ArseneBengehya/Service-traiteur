import { prisma } from "@/lib/prisma";
import { hashPassword, requireAdmin } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { handleApiError, HttpError, ok, parseJsonBody } from "@/lib/http";
import { userCreateByAdminSchema } from "@/lib/validators/operations";

export async function GET(request: Request) {
  try {
    const session = await requireAdmin();
    const url = new URL(request.url);
    const roleParam = url.searchParams.get("role");

    const where: Record<string, unknown> = {};
    if (
      roleParam &&
      ["SUPER_ADMIN", "ADMIN", "MEMBRE", "CLIENT"].includes(roleParam)
    ) {
      where.role = roleParam;
    }

    const users = await prisma.user.findMany({
      where,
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
        createdAt: true,
        updatedAt: true,
      },
      orderBy: [{ role: "asc" }, { createdAt: "desc" }],
    });

    // Un ADMIN voit la liste mais l'UI / mutations restreignent strictement les modifications
    return ok({
      users,
      currentRole: session.role,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const session = await requireAdmin();
    const body = await parseJsonBody(request);
    const data = userCreateByAdminSchema.parse(body);

    // Hiérarchie stricte : un ADMIN ne peut créer que des MEMBRE
    if (session.role === "ADMIN" && data.role !== "MEMBRE") {
      throw new HttpError(
        403,
        "Un administrateur ne peut créer que des comptes MEMBRE. Seul le SUPER_ADMIN gère les comptes ADMIN et SUPER_ADMIN.",
      );
    }

    const existing = await prisma.user.findUnique({
      where: { email: data.email },
      select: { id: true },
    });
    if (existing) {
      throw new HttpError(409, "Un compte existe déjà avec cette adresse email.");
    }

    const passwordHash = await hashPassword(data.password);

    const created = await prisma.user.create({
      data: {
        nom: data.nom,
        prenom: data.prenom,
        email: data.email,
        telephone: data.telephone,
        passwordHash,
        role: data.role,
        posteGroupe: data.posteGroupe || null,
        entreprise: data.entreprise || null,
        estActif: data.estActif,
      },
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
        createdAt: true,
      },
    });

    await logAudit({
      actor: session,
      action: "USER_CREATE",
      entity: "User",
      entityId: created.id,
      details: `Création du compte ${created.email} avec le rôle ${created.role}.`,
    });

    return ok({ user: created }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
