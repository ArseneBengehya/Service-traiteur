import type { ReactNode } from "react";
import { cn } from "@/lib/format";
import type { BadgeTone } from "@/types";

interface BadgeProps {
  tone?: BadgeTone;
  solid?: boolean;
  className?: string;
  children: ReactNode;
}

const softClasses: Record<BadgeTone, string> = {
  neutral: "bg-surface text-fg border border-border-strong",
  amber: "bg-ambre/15 text-ambre border border-ambre/35",
  emerald: "bg-emeraude/15 text-emeraude border border-emeraude/35",
  coral: "bg-corail/15 text-corail border border-corail/35",
};

const solidClasses: Record<BadgeTone, string> = {
  neutral: "bg-fg text-bg border border-fg",
  amber: "bg-ambre text-blanc border border-ambre",
  emerald: "bg-emeraude text-blanc border border-emeraude",
  coral: "bg-corail text-blanc border border-corail",
};

export function Badge({
  tone = "neutral",
  solid = false,
  className,
  children,
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        solid ? solidClasses[tone] : softClasses[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
