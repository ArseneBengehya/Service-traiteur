import type { HTMLAttributes } from "react";
import { cn } from "@/lib/format";

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  elevated?: boolean;
  interactive?: boolean;
}

export function Card({
  elevated = false,
  interactive = false,
  className,
  children,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-border p-5 transition-all duration-150",
        elevated ? "bg-surface-elevated" : "bg-surface",
        interactive && "hover:border-ambre/60 hover:-translate-y-0.5",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}
