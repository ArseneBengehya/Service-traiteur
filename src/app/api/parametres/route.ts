import { prisma } from "@/lib/prisma";
import { getSession, requireAdmin } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { handleApiError, ok, parseJsonBody } from "@/lib/http";
import { getParametresGeneraux, getPublicParametres } from "@/lib/parametres";
import { parametreGeneralSchema } from "@/lib/validators/parametres";

export async function GET() {
  try {
    const session = await getSession();
    if (session && (session.role === "ADMIN" || session.role === "SUPER_ADMIN")) {
      const full = await getParametresGeneraux();
      return ok(full);
    }
    const pub = await getPublicParametres();
    return ok(pub);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await requireAdmin();
    const body = await parseJsonBody(request);
    const data = parametreGeneralSchema.parse(body);

    const existing = await prisma.parametreGeneral.findFirst({
      orderBy: { id: "asc" },
      select: { id: true },
    });

    const saved = existing
      ? await prisma.parametreGeneral.update({
          where: { id: existing.id },
          data: {
            ...data,
            updatedById: session.id,
          },
          include: {
            updatedBy: {
              select: { id: true, nom: true, prenom: true, email: true, role: true },
            },
          },
        })
      : await prisma.parametreGeneral.create({
          data: {
            ...data,
            updatedById: session.id,
          },
          include: {
            updatedBy: {
              select: { id: true, nom: true, prenom: true, email: true, role: true },
            },
          },
        });

    await logAudit({
      actor: session,
      action: "PARAMETRES_UPDATE",
      entity: "ParametreGeneral",
      entityId: saved.id,
      details: `Mise à jour des paramètres généraux (${data.nomGroupe}, devise ${data.devisePrincipale}, acompte ${data.tauxAcompteDefaut}%, taxe ${data.tauxTaxe}%).`,
    });

    return ok({
      ...saved,
      tauxTaxe: Number(saved.tauxTaxe),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
