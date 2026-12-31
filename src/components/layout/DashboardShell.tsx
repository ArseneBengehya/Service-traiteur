"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarDays,
  ClipboardList,
  FileText,
  LayoutDashboard,
  Menu,
  MessageSquare,
  Settings,
  ShieldCheck,
  UserCircle2,
  Users,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { cn } from "@/lib/format";
import type { SessionUser } from "@/types";
import { RoleBadge } from "@/components/ui/RoleBadge";
import { Avatar } from "@/components/ui/Avatar";

export type SidebarIconName =
  | "dashboard"
  | "settings"
  | "file"
  | "clipboard"
  | "users"
  | "shield"
  | "chat"
  | "calendar"
  | "utensils"
  | "profile";

const iconMap = {
  dashboard: LayoutDashboard,
  settings: Settings,
  file: FileText,
  clipboard: ClipboardList,
  users: Users,
  shield: ShieldCheck,
  chat: MessageSquare,
  calendar: CalendarDays,
  utensils: UtensilsCrossed,
  profile: UserCircle2,
};

export interface SidebarNavItem {
  href: string;
  label: string;
  icon: SidebarIconName;
  exact?: boolean;
}

interface DashboardShellProps {
  title: string;
  subtitle: string;
  user: SessionUser;
  items: SidebarNavItem[];
  children: ReactNode;
}

export function DashboardShell({
  title,
  subtitle,
  user,
  items,
  children,
}: DashboardShellProps) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (!sidebarOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSidebarOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [sidebarOpen]);

  function isItemActive(item: SidebarNavItem) {
    if (item.exact) return pathname === item.href;
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  }

  const navContent = (
    <div className="flex flex-col gap-6">
      <div className="rounded-2xl border border-border bg-surface p-4 flex items-center gap-3">
        <Avatar
          prenom={user.prenom}
          nom={user.nom}
          avatarUrl={user.avatarUrl}
          size="md"
        />
        <div className="min-w-0 space-y-1">
          <p className="text-sm font-bold text-fg truncate">
            {user.prenom} {user.nom}
          </p>
          <p className="text-xs text-fg-muted truncate">
            {user.posteGroupe || user.email}
          </p>
          <RoleBadge role={user.role} />
        </div>
      </div>

      <nav className="flex flex-col gap-1.5" aria-label="Navigation de l'espace">
        {items.map((item) => {
          const Icon = iconMap[item.icon];
          const active = isItemActive(item);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setSidebarOpen(false)}
              className={cn(
                "flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition-colors border",
                active
                  ? "bg-ambre/15 text-ambre border-ambre/35"
                  : "text-fg-muted border-transparent hover:bg-surface hover:text-fg",
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border pb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-fg tracking-tight">
            {title}
          </h1>
          <p className="mt-1 text-sm text-fg-muted">{subtitle}</p>
        </div>

        <button
          type="button"
          onClick={() => setSidebarOpen(true)}
          className="lg:hidden inline-flex items-center gap-2 self-start rounded-xl border border-border-strong bg-surface px-4 py-2 text-sm font-medium text-fg hover:border-ambre transition-colors cursor-pointer"
        >
          <Menu className="h-4 w-4" />
          Menu de l&apos;espace
        </button>
      </div>

      {/* Full-screen mobile drawer for workspace sidebar */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex flex-col bg-bg"
          role="dialog"
          aria-modal="true"
          aria-label={`Menu ${title}`}
        >
          <div className="flex h-16 shrink-0 items-center justify-between border-b border-border px-4">
            <span className="font-bold text-base text-fg">{title}</span>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Fermer le menu de l'espace"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-ambre bg-surface text-fg hover:bg-ambre/15 transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-4 py-6">{navContent}</div>
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="hidden lg:block sticky top-24 self-start">
          {navContent}
        </aside>
        <div className="min-w-0 space-y-6">{children}</div>
      </div>
    </div>
  );
}
