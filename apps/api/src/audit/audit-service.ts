import { maskCuit } from "@vep/business-rules";
import type { Prisma, PrismaClient } from "@vep/database";

export const AUDIT_ACTIONS = {
  LOGIN_SUCCESS: "LOGIN_SUCCESS",
  CLIENT_CREATED: "CLIENT_CREATED",
  CLIENT_UPDATED: "CLIENT_UPDATED",
  CLIENT_DEACTIVATED: "CLIENT_DEACTIVATED",
  CLIENT_REACTIVATED: "CLIENT_REACTIVATED",
  CLIENTS_IMPORTED: "CLIENTS_IMPORTED",
  INVITATION_CREATED: "INVITATION_CREATED",
  INVITATION_REVOKED: "INVITATION_REVOKED",
  INVITATION_ACCEPTED: "INVITATION_ACCEPTED",
  BATCH_CONFIRMED: "BATCH_CONFIRMED",
  BATCH_ITEM_SENT: "BATCH_ITEM_SENT",
} as const;

export type AuditAction = (typeof AUDIT_ACTIONS)[keyof typeof AUDIT_ACTIONS];

export type AuditWrite = {
  organizationId: string;
  actorUserId?: string | null;
  action: AuditAction;
  entityType: string;
  entityId?: string | null;
  summary: string;
};

type AuditDb = PrismaClient | Prisma.TransactionClient;

/** Enmascara secuencias de 11 dígitos para que un nombre no deje un CUIT completo en el resumen. */
export function sanitizeAuditSummary(summary: string): string {
  return summary.replace(/\d{11}/g, (digits) => maskCuit(digits));
}

/** Persiste un evento. El summary no debe incluir secretos ni CUIT completo. */
export async function recordAudit(db: AuditDb, event: AuditWrite) {
  await db.auditLog.create({
    data: {
      organizationId: event.organizationId,
      actorUserId: event.actorUserId ?? null,
      action: event.action,
      entityType: event.entityType,
      entityId: event.entityId ?? null,
      summary: sanitizeAuditSummary(event.summary),
    },
  });
}
