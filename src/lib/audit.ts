import { prisma } from "@/lib/prisma";
import type { SessionUser } from "@/types";

export interface AuditEntryInput {
  actor: Pick<SessionUser, "id" | "email" | "role">;
  action: string;
  entity: string;
  entityId?: number | string | null;
  details: string;
}

export async function logAudit(entry: AuditEntryInput): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: entry.actor.id,
        actorEmail: entry.actor.email,
        actorRole: entry.actor.role,
        action: entry.action,
        entity: entry.entity,
        entityId:
          entry.entityId !== undefined && entry.entityId !== null
            ? String(entry.entityId)
            : null,
        details: entry.details,
      },
    });
  } catch (error) {
    // Ne jamais bloquer une opération métier valide si le journal échoue
    console.error("[AUDIT LOG ERROR]", error);
  }
}
