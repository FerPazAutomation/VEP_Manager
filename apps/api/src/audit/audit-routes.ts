import type { FastifyInstance } from "fastify";
import type { PrismaClient } from "@vep/database";
import type { AuditListResponse } from "@vep/shared";
import { authOf, type Guards } from "../auth/guards.js";

export type AuditRoutesOptions = { db: PrismaClient; guards: Guards };

const LIST_LIMIT = 50;

/** Lista la auditoría del estudio de la sesión. ORG_ADMIN y ACCOUNTANT. */
export async function auditRoutes(app: FastifyInstance, options: AuditRoutesOptions) {
  const { db, guards } = options;

  app.get("/audit", { preHandler: guards.requireAuth }, async (request) => {
    const { organization } = authOf(request);
    const rows = await db.auditLog.findMany({
      where: { organizationId: organization.id },
      orderBy: { createdAt: "desc" },
      take: LIST_LIMIT,
      include: { actor: { select: { name: true } } },
    });

    const body: AuditListResponse = {
      events: rows.map((row) => ({
        id: row.id,
        action: row.action,
        summary: row.summary,
        actorName: row.actor?.name ?? null,
        createdAt: row.createdAt.toISOString(),
      })),
    };
    return body;
  });
}
