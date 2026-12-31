import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { SuperAdminUsersManager } from "@/components/forms/SuperAdminUsersManager";

export const dynamic = "force-dynamic";

export default async function SuperAdminUtilisateursPage() {
  const session = await getSession();
  if (!session) redirect("/connexion?redirect=/super-admin/utilisateurs");

  const users = await prisma.user.findMany({
    select: {
      id: true,
      nom: true,
      prenom: true,
      email: true,
      telephone: true,
      role: true,
      posteGroupe: true,
      entreprise: true,
      estActif: true,
      createdAt: true,
    },
    orderBy: [{ role: "asc" }, { createdAt: "desc" }],
  });

  return (
    <SuperAdminUsersManager
      currentUserId={session.id}
      initialUsers={users.map((u) => ({ ...u, createdAt: u.createdAt.toISOString() }))}
    />
  );
}
