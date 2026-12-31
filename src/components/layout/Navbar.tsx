"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChefHat,
  LogOut,
  Menu,
  MessageSquare,
  ShieldCheck,
  User,
  UserCircle2,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { cn } from "@/lib/format";
import { ROLE_HOME_PATHS, type Role, type SessionUser } from "@/types";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { Button } from "@/components/ui/Button";
import { Avatar } from "@/components/ui/Avatar";
import { RoleBadge } from "@/components/ui/RoleBadge";
import { useToast } from "@/components/ui/Toast";

interface NavbarProps {
  nomGroupe: string;
  user: SessionUser | null;
}

interface NavItem {
  href: string;
  label: string;
}

function getProfilePath(role: Role): string {
  if (role === "SUPER_ADMIN") return "/super-admin/profil";
  if (role === "ADMIN") return "/admin/profil";
  if (role === "MEMBRE") return "/membre/profil";
  return "/mon-compte?tab=profil";
}

export function Navbar({ nomGroupe, user }: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const toast = useToast();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  // Verrouille le scroll de la page et gère la touche Échap quand le Drawer plein écran est ouvert
  useEffect(() => {
    if (!mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileOpen]);

  const navItems: NavItem[] = [
    { href: "/", label: "Accueil" },
    { href: "/menus", label: "Menus" },
    { href: "/devis", label: "Simulateur de devis" },
  ];

  if (user) {
    if (user.role === "CLIENT") {
      navItems.push({ href: "/mon-compte", label: "Mon espace" });
    } else if (user.role === "MEMBRE") {
      navItems.push({ href: "/membre", label: "Espace membre" });
      navItems.push({ href: "/chat", label: "Chat équipe" });
    } else if (user.role === "ADMIN") {
      navItems.push({ href: "/admin", label: "Administration" });
      navItems.push({ href: "/chat", label: "Chat équipe" });
    } else if (user.role === "SUPER_ADMIN") {
      navItems.push({ href: "/super-admin", label: "Gouvernance" });
      navItems.push({ href: "/admin", label: "Admin" });
      navItems.push({ href: "/chat", label: "Chat équipe" });
    }
  }

  async function handleLogout() {
    setLoggingOut(true);
    try {
      const res = await fetch("/api/auth/logout", { method: "POST" });
      if (!res.ok) throw new Error("Erreur lors de la déconnexion");
      toast.success("Déconnexion effectuée");
      setMobileOpen(false);
      router.push("/");
      router.refresh();
    } catch {
      toast.error("Impossible de vous déconnecter pour le moment.");
    } finally {
      setLoggingOut(false);
    }
  }

  function isActive(href: string) {
    const cleanHref = href.split("?")[0];
    if (cleanHref === "/") return pathname === "/";
    return pathname === cleanHref || pathname.startsWith(`${cleanHref}/`);
  }

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-border bg-bg/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="flex items-center gap-2.5 text-fg font-bold tracking-tight shrink-0"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-ambre text-blanc shadow-sm">
              <ChefHat className="h-5 w-5" />
            </span>
            <span className="text-base sm:text-lg">{nomGroupe}</span>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden lg:flex items-center gap-1" aria-label="Navigation principale">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "rounded-xl px-3.5 py-2 text-sm font-medium transition-colors flex items-center gap-1.5",
                  isActive(item.href)
                    ? "bg-ambre/15 text-ambre"
                    : "text-fg-muted hover:text-fg hover:bg-surface",
                )}
              >
                {item.href === "/chat" && <MessageSquare className="h-3.5 w-3.5" />}
                {item.href === "/super-admin" && <ShieldCheck className="h-3.5 w-3.5" />}
                {item.href === "/menus" && <UtensilsCrossed className="h-3.5 w-3.5" />}
                {item.label}
              </Link>
            ))}
          </nav>

          {/* Right actions */}
          <div className="flex items-center gap-2.5">
            <ThemeToggle />

            {user ? (
              <div className="hidden sm:flex items-center gap-2.5">
                <Link
                  href={getProfilePath(user.role)}
                  title="Mon profil"
                  className="flex items-center gap-2 rounded-xl border border-border px-2.5 py-1.5 hover:border-ambre transition-colors"
                >
                  <Avatar
                    prenom={user.prenom}
                    nom={user.nom}
                    avatarUrl={user.avatarUrl}
                    size="sm"
                  />
                  <div className="hidden xl:block text-left leading-tight">
                    <p className="text-xs font-semibold text-fg">
                      {user.prenom} {user.nom}
                    </p>
                    <p className="text-[11px] text-fg-muted">
                      {user.posteGroupe || user.role}
                    </p>
                  </div>
                </Link>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleLogout}
                  loading={loggingOut}
                  aria-label="Se déconnecter"
                >
                  <LogOut className="h-4 w-4" />
                  <span className="hidden md:inline">Sortir</span>
                </Button>
              </div>
            ) : (
              <div className="hidden sm:flex items-center gap-2">
                <Link href="/connexion">
                  <Button variant="outline" size="sm">
                    <User className="h-4 w-4" />
                    Connexion
                  </Button>
                </Link>
                <Link href="/devis">
                  <Button variant="primary" size="sm">
                    Demander un devis
                  </Button>
                </Link>
              </div>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Ouvrir le menu"
              className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border-strong bg-surface text-fg hover:border-ambre transition-colors cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Full-screen mobile drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex flex-col bg-bg"
          role="dialog"
          aria-modal="true"
          aria-label="Menu de navigation"
        >
          {/* Drawer top bar */}
          <div className="flex h-16 shrink-0 items-center justify-between gap-4 border-b border-border px-4">
            <Link
              href="/"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2.5 text-fg font-bold tracking-tight"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-ambre text-blanc shadow-sm">
                <ChefHat className="h-5 w-5" />
              </span>
              <span className="text-base">{nomGroupe}</span>
            </Link>

            <div className="flex items-center gap-2">
              <ThemeToggle />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Fermer le menu"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-ambre bg-surface text-fg hover:bg-ambre/15 transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Drawer scrollable body */}
          <div className="flex-1 overflow-y-auto px-4 py-6 space-y-6">
            {user && (
              <Link
                href={getProfilePath(user.role)}
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-4 hover:border-ambre transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar
                    prenom={user.prenom}
                    nom={user.nom}
                    avatarUrl={user.avatarUrl}
                    size="md"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-fg truncate">
                      {user.prenom} {user.nom}
                    </p>
                    <p className="text-xs text-fg-muted truncate">{user.email}</p>
                  </div>
                </div>
                <RoleBadge role={user.role} />
              </Link>
            )}

            <nav className="flex flex-col gap-1.5" aria-label="Navigation mobile">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "flex items-center gap-3 rounded-2xl px-4 py-3.5 text-base font-semibold transition-colors",
                    isActive(item.href)
                      ? "bg-ambre/15 text-ambre"
                      : "text-fg hover:bg-surface",
                  )}
                >
                  {item.href === "/chat" && <MessageSquare className="h-5 w-5 shrink-0" />}
                  {item.href === "/super-admin" && <ShieldCheck className="h-5 w-5 shrink-0" />}
                  {item.href === "/menus" && <UtensilsCrossed className="h-5 w-5 shrink-0" />}
                  <span>{item.label}</span>
                </Link>
              ))}

              {user && (
                <Link
                  href={getProfilePath(user.role)}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "flex items-center gap-3 rounded-2xl px-4 py-3.5 text-base font-semibold transition-colors",
                    isActive(getProfilePath(user.role))
                      ? "bg-ambre/15 text-ambre"
                      : "text-fg hover:bg-surface",
                  )}
                >
                  <UserCircle2 className="h-5 w-5 shrink-0" />
                  <span>Mon profil</span>
                </Link>
              )}
            </nav>
          </div>

          {/* Drawer footer */}
          <div className="shrink-0 border-t border-border bg-surface p-4 space-y-2.5">
            {user ? (
              <div className="flex flex-col gap-2">
                <Link
                  href={ROLE_HOME_PATHS[user.role]}
                  onClick={() => setMobileOpen(false)}
                >
                  <Button variant="primary" size="lg" className="w-full">
                    Aller à mon tableau de bord
                  </Button>
                </Link>
                <Button
                  variant="outline"
                  size="lg"
                  onClick={handleLogout}
                  loading={loggingOut}
                  className="w-full"
                >
                  <LogOut className="h-4 w-4" />
                  Se déconnecter
                </Button>
              </div>
            ) : (
              <>
                <Link href="/devis" onClick={() => setMobileOpen(false)}>
                  <Button variant="primary" size="lg" className="w-full">
                    Simulateur de devis
                  </Button>
                </Link>
                <Link href="/connexion" onClick={() => setMobileOpen(false)}>
                  <Button variant="outline" size="lg" className="w-full">
                    Connexion / Inscription
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
