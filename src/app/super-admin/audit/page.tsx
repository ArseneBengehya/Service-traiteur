import { ShieldAlert } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { RoleBadge } from "@/components/ui/RoleBadge";
import { formatDateFr } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function SuperAdminAuditPage() {
  const logs = await prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-fg">
            Journal d&apos;audit des actions critiques ({logs.length})
          </h2>
          <p className="text-xs text-fg-muted">
            Traçabilité des modifications de paramètres, comptes, devis, commandes et paiements.
          </p>
        </div>
        <Badge tone="amber">
          <ShieldAlert className="h-3.5 w-3.5" />
          Super Admin uniquement
        </Badge>
      </div>

      {logs.length === 0 ? (
        <p className="py-10 text-center text-sm text-fg-muted">
          Aucune action critique enregistrée pour le moment.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs uppercase text-fg-muted">
                <th className="py-2 pr-4 whitespace-nowrap">Date</th>
                <th className="py-2 pr-4 whitespace-nowrap">Acteur</th>
                <th className="py-2 pr-4 whitespace-nowrap">Rôle</th>
                <th className="py-2 pr-4 whitespace-nowrap">Action</th>
                <th className="py-2 pr-4 whitespace-nowrap">Entité</th>
                <th className="py-2 pr-4">Détails</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {logs.map((log) => (
                <tr key={log.id}>
                  <td className="py-2.5 pr-4 text-xs text-fg-muted whitespace-nowrap">
                    {formatDateFr(log.createdAt, true)}
                  </td>
                  <td className="py-2.5 pr-4 text-xs font-medium text-fg whitespace-nowrap">
                    {log.actorEmail}
                  </td>
                  <td className="py-2.5 pr-4 whitespace-nowrap">
                    <RoleBadge role={log.actorRole} />
                  </td>
                  <td className="py-2.5 pr-4 whitespace-nowrap">
                    <Badge tone="neutral">{log.action}</Badge>
                  </td>
                  <td className="py-2.5 pr-4 text-xs text-fg-muted whitespace-nowrap">
                    {log.entity}
                    {log.entityId ? ` #${log.entityId}` : ""}
                  </td>
                  <td className="py-2.5 pr-4 text-xs text-fg">{log.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
