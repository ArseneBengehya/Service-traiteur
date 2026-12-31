import { prisma } from "@/lib/prisma";
import { requireTeamMember } from "@/lib/auth";
import { handleApiError, HttpError, ok, parseJsonBody } from "@/lib/http";
import { messageChatCreateSchema } from "@/lib/validators/operations";

export async function GET(request: Request) {
  try {
    // STRICTEMENT réservé aux SUPER_ADMIN, ADMIN, MEMBRE -> CLIENT reçoit 403
    await requireTeamMember();

    const url = new URL(request.url);
    const canalParam = url.searchParams.get("canal");

    const where =
      canalParam && ["GENERAL", "CUISINE_LOGISTIQUE", "ANNONCES"].includes(canalParam)
        ? { canal: canalParam as "GENERAL" | "CUISINE_LOGISTIQUE" | "ANNONCES" }
        : undefined;

    const messages = await prisma.messageChat.findMany({
      where,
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
      orderBy: [{ estEpingle: "desc" }, { createdAt: "asc" }],
      take: 200,
    });

    return ok({ messages });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    // STRICTEMENT réservé aux SUPER_ADMIN, ADMIN, MEMBRE -> CLIENT reçoit 403
    const session = await requireTeamMember();
    const body = await parseJsonBody(request);
    const data = messageChatCreateSchema.parse(body);

    // Canal #annonces : seuls ADMIN et SUPER_ADMIN peuvent y publier
    if (
      data.canal === "ANNONCES" &&
      session.role !== "ADMIN" &&
      session.role !== "SUPER_ADMIN"
    ) {
      throw new HttpError(
        403,
        "Seuls les administrateurs et le super administrateur peuvent publier dans #annonces.",
      );
    }

    const created = await prisma.messageChat.create({
      data: {
        auteurId: session.id,
        canal: data.canal,
        contenu: data.contenu,
        referenceCommande: data.referenceCommande ? data.referenceCommande : null,
      },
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

    return ok({ message: created }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
