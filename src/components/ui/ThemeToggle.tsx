"use client";

import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/format";

export function ThemeToggle({ className }: { className?: string }) {
  function handleToggle() {
    const root = document.documentElement;
    const isDark = root.classList.contains("dark");
    if (isDark) {
      root.classList.remove("dark");
      window.localStorage.setItem("theme", "light");
    } else {
      root.classList.add("dark");
      window.localStorage.setItem("theme", "dark");
    }
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label="Basculer entre le mode clair et le mode sombre"
      title="Changer de thème"
      className={cn(
        "inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border-strong bg-surface text-fg hover:border-ambre hover:text-ambre transition-colors cursor-pointer",
        className,
      )}
    >
      <Sun className="h-4 w-4 hidden dark:block" />
      <Moon className="h-4 w-4 block dark:hidden" />
    </button>
  );
}
