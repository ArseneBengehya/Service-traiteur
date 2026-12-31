import { Badge } from "@/components/ui/Badge";
import { ROLE_LABELS, type Role } from "@/types";

export function RoleBadge({ role }: { role: Role }) {
  if (role === "SUPER_ADMIN") {
    return (
      <Badge tone="amber" solid>
        {ROLE_LABELS[role]}
      </Badge>
    );
  }
  if (role === "ADMIN") {
    return <Badge tone="amber">{ROLE_LABELS[role]}</Badge>;
  }
  if (role === "CLIENT") {
    return <Badge tone="emerald">{ROLE_LABELS[role]}</Badge>;
  }
  return <Badge tone="neutral">{ROLE_LABELS[role]}</Badge>;
}
