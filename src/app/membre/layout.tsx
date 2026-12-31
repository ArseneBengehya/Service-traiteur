import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { DashboardShell, type SidebarNavItem } from "@/components/layout/DashboardShell";
import { ROLE_HOME_PATHS } from "@/types";

export const dynamic = "force-dynamic";

const NAV_ITEMS: SidebarNavItem[] = [
  { href: "/membre", label: "Vue d'ensemble", icon: "dashboard", exact: true },
  { href: "/membre/configurations", label: "Configurations (lecture)", icon: "utensils" },
  { href: "/membre/planning", label: "Planning & commandes", icon: "calendar" },
  { href: "/chat", label: "Chat d'équipe", icon: "chat" },
  { href: "/membre/profil", label: "Mon profil", icon: "profile" },
];

export default async function MembreLayout({ children }: { children: ReactNode }) {
  const user = await getSession();
  if (!user) redirect("/connexion?redirect=/membre");
  if (user.role !== "MEMBRE") redirect(ROLE_HOME_PATHS[user.role]);

  return (
    <DashboardShell
      title="Espace Membre"
      subtitle="Consultation en lecture seule des configurations, planning de production et chat d'équipe."
      user={user}
      items={NAV_ITEMS}
    >
      {children}
    </DashboardShell>
  );
}
