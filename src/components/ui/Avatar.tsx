import { cn, getInitials } from "@/lib/format";

interface AvatarProps {
  prenom: string;
  nom: string;
  avatarUrl?: string | null;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const sizeMap = {
  sm: "h-8 w-8 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-14 w-14 text-lg",
};

export function Avatar({
  prenom,
  nom,
  avatarUrl,
  size = "md",
  className,
}: AvatarProps) {
  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={`${prenom} ${nom}`}
        className={cn(
          "rounded-full object-cover border border-border-strong shrink-0",
          sizeMap[size],
          className,
        )}
      />
    );
  }

  return (
    <div
      aria-label={`${prenom} ${nom}`}
      className={cn(
        "rounded-full bg-ambre/15 border border-ambre/40 text-ambre font-bold flex items-center justify-center shrink-0 select-none",
        sizeMap[size],
        className,
      )}
    >
      {getInitials(prenom, nom)}
    </div>
  );
}
