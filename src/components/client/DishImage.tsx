"use client";

import { useState } from "react";
import { UtensilsCrossed } from "lucide-react";
import { cn } from "@/lib/format";

interface DishImageProps {
  src: string;
  alt: string;
  className?: string;
  iconSize?: "sm" | "md" | "lg";
}

const iconSizeMap = {
  sm: "h-7 w-7",
  md: "h-10 w-10",
  lg: "h-14 w-14",
};

export function DishImage({
  src,
  alt,
  className,
  iconSize = "md",
}: DishImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={cn(
          "relative flex items-center justify-center bg-noir overflow-hidden",
          className,
        )}
      >
        <div className="absolute inset-0 bg-ambre/15" />
        <UtensilsCrossed className={cn("text-ambre relative z-10", iconSizeMap[iconSize])} />
      </div>
    );
  }

  return (
    <div className={cn("relative bg-noir overflow-hidden", className)}>
      <img
        src={src}
        alt={alt}
        onError={() => setFailed(true)}
        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
      />
    </div>
  );
}
