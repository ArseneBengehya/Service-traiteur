import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { DashboardShell, type SidebarNavItem } from "@/components/layout/DashboardShell";
import { ROLE_HOME_PATHS } from "@/types";

export const dynamic = "force-dynamic";

const NAV_ITEMS: SidebarNavItem[] = [
  { href: "/super-admin", label: "Gouvernance", icon: "shield", exact: true },
  { href: "/super-admin/menus", label: "Menus & plats", icon: "utensils" },
  { href: "/super-admin/utilisateurs", label: "Comptes & rôles", icon: "users" },
  { href: "/super-admin/parametres", label: "Paramètres système", icon: "settings" },
  { href: "/super-admin/operations", label: "Audit opérations", icon: "clipboard" },
  { href: "/super-admin/audit", label: "Journal d'audit", icon: "file" },
  { href: "/admin", label: "Vue Admin", icon: "dashboard" },
  { href: "/chat", label: "Chat d'équipe", icon: "chat" },
  { href: "/super-admin/profil", label: "Mon profil", icon: "profile" },
];

export default async function SuperAdminLayout({ children }: { children: ReactNode }) {
  const user = await getSession();
  if (!user) redirect("/connexion?redirect=/super-admin");
  if (user.role !== "SUPER_ADMIN") redirect(ROLE_HOME_PATHS[user.role]);

  return (
    <DashboardShell
      title="Gouvernance Super Admin"
      subtitle="Contrôle global du système, des habilitations, des finances et des paramètres critiques."
      user={user}
      items={NAV_ITEMS}
    >
      {children}
    </DashboardShell>
  );
}
