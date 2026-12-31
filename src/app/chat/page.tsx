import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession, isTeamRole } from "@/lib/auth";
import { ChatClient } from "@/components/chat/ChatClient";
import { Badge } from "@/components/ui/Badge";

export const dynamic = "force-dynamic";

export default async function ChatPage() {
  const user = await getSession();
  if (!user) redirect("/connexion?redirect=/chat");
  if (!isTeamRole(user.role)) redirect("/mon-compte?denied=chat");

  const [messagesRows, commandesRows] = await Promise.all([
    prisma.messageChat.findMany({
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
    }),
    prisma.commande.findMany({
      select: { reference: true },
      orderBy: { dateValidation: "desc" },
      take: 50,
    }),
  ]);

  const initialMessages = messagesRows.map((m) => ({
    ...m,
    createdAt: m.createdAt.toISOString(),
  }));

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div className="space-y-1.5">
        <Badge tone="amber">Équipe interne uniquement</Badge>
        <h1 className="text-3xl font-bold text-fg tracking-tight">
          Chat interne d&apos;équipe
        </h1>
        <p className="text-sm text-fg-muted">
          Espace privé strictement réservé aux membres, administrateurs et super administrateur.
        </p>
      </div>

      <ChatClient
        user={user}
        initialMessages={initialMessages}
        commandeRefs={commandesRows.map((c) => c.reference)}
      />
    </div>
  );
}
