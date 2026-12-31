import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { DashboardShell, type SidebarNavItem } from "@/components/layout/DashboardShell";
import { ROLE_HOME_PATHS } from "@/types";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const user = await getSession();
  if (!user) redirect("/connexion?redirect=/admin");
  if (user.role !== "ADMIN" && user.role !== "SUPER_ADMIN") {
    redirect(ROLE_HOME_PATHS[user.role]);
  }

  const items: SidebarNavItem[] = [
    { href: "/admin", label: "Tableau de bord", icon: "dashboard", exact: true },
    { href: "/admin/menus", label: "Menus & plats", icon: "utensils" },
    { href: "/admin/devis", label: "Devis", icon: "file" },
    { href: "/admin/commandes", label: "Commandes & paiements", icon: "clipboard" },
    { href: "/admin/parametres", label: "Paramètres & catalogue", icon: "settings" },
    { href: "/chat", label: "Chat d'équipe", icon: "chat" },
    { href: "/admin/profil", label: "Mon profil", icon: "profile" },
  ];
  if (user.role === "SUPER_ADMIN") {
    items.push({ href: "/super-admin", label: "Retour gouvernance", icon: "shield" });
  }

  return (
    <DashboardShell
      title="Administration"
      subtitle="Pilotage quotidien des devis, commandes, paiements, catalogues et membres."
      user={user}
      items={items}
    >
      {children}
    </DashboardShell>
  );
}
