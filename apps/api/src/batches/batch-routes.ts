import type { FastifyInstance } from "fastify";
import { z } from "zod";
import {
  contactChannelFor,
  currentTaxPeriod,
  instrumentFor,
  maskCuit,
  taxPeriodLabel,
} from "@vep/business-rules";
import { Prisma, type PrismaClient } from "@vep/database";
import type { SimulatedBatchResponse } from "@vep/shared";
import { AUDIT_ACTIONS, recordAudit } from "../audit/audit-service.js";
import { authOf, type Guards, sendError } from "../auth/guards.js";

export type BatchRoutesOptions = {
  db: PrismaClient;
  guards: Guards;
  /** Reloj inyectable para tests del período. Por defecto, ahora. */
  now?: () => Date;
};

const ClientParams = z.object({ clientId: z.string().min(1).max(64) });

async function loadSimulatedBatch(
  db: PrismaClient,
  organizationId: string,
  now: Date,
): Promise<SimulatedBatchResponse> {
  const period = currentTaxPeriod(now);
  const [clients, confirmation, followups] = await Promise.all([
    db.client.findMany({
      where: { organizationId, isActive: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true, cuit: true, phone: true, email: true, preferredPaymentMethod: true },
    }),
    db.batchConfirmation.findUnique({
      where: { organizationId_year_month: { organizationId, year: period.year, month: period.month } },
      include: { confirmedBy: { select: { name: true } } },
    }),
    db.batchItemFollowup.findMany({
      where: { organizationId, year: period.year, month: period.month },
      select: { clientId: true },
    }),
  ]);

  const sentIds = new Set(followups.map((row) => row.clientId));
  const items = clients.map((client) => ({
    clientId: client.id,
    name: client.name,
    cuitMasked: maskCuit(client.cuit),
    preferredPaymentMethod: client.preferredPaymentMethod,
    instrument: instrumentFor(client.preferredPaymentMethod),
    contactChannel: contactChannelFor(client.phone, client.email),
    status: sentIds.has(client.id) ? ("ENVIADO" as const) : ("PENDIENTE" as const),
  }));
  const sent = items.filter((item) => item.status === "ENVIADO").length;

  return {
    simulated: true,
    period: { year: period.year, month: period.month, label: taxPeriodLabel(period) },
    items,
    summary: { total: items.length, pending: items.length - sent, sent },
    confirmation: confirmation
      ? { confirmedAt: confirmation.confirmedAt.toISOString(), confirmedByName: confirmation.confirmedBy.name }
      : null,
  };
}

/**
 * Lote simulado del mes corriente. No conecta ARCA ni pide claves fiscales.
 * El estudio sale de la sesión. Solo clientes activos.
 * Confirmar registra el OK humano. Marcar enviado es manual: no manda WhatsApp ni email.
 */
export async function batchRoutes(app: FastifyInstance, options: BatchRoutesOptions) {
  const { db, guards } = options;
  const now = options.now ?? (() => new Date());

  app.get("/batches/simulated", { preHandler: guards.requireAuth }, async (request) => {
    const { organization } = authOf(request);
    return loadSimulatedBatch(db, organization.id, now());
  });

  app.post("/batches/simulated/confirm", { preHandler: guards.requireAuth }, async (request, reply) => {
    const { organization, user } = authOf(request);
    const instant = now();
    const batch = await loadSimulatedBatch(db, organization.id, instant);

    if (batch.items.length === 0) {
      return sendError(reply, 400, {
        error: "INVALID_REQUEST",
        message: "No hay clientes activos para confirmar el lote de este mes.",
      });
    }

    if (!batch.confirmation) {
      try {
        const created = await db.batchConfirmation.create({
          data: {
            organizationId: organization.id,
            year: batch.period.year,
            month: batch.period.month,
            confirmedByUserId: user.id,
          },
        });
        await recordAudit(db, {
          organizationId: organization.id,
          actorUserId: user.id,
          action: AUDIT_ACTIONS.BATCH_CONFIRMED,
          entityType: "batch",
          entityId: created.id,
          summary: `Confirmación del lote ${batch.period.label}`,
        });
      } catch (error) {
        if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") throw error;
      }
    }

    return loadSimulatedBatch(db, organization.id, instant);
  });

  app.post("/batches/simulated/items/:clientId/sent", { preHandler: guards.requireAuth }, async (request, reply) => {
    const { organization, user } = authOf(request);
    const params = ClientParams.safeParse(request.params);
    if (!params.success) {
      return sendError(reply, 400, { error: "INVALID_REQUEST", message: "Pedido inválido." });
    }

    const instant = now();
    const batch = await loadSimulatedBatch(db, organization.id, instant);
    if (!batch.confirmation) {
      return sendError(reply, 400, {
        error: "INVALID_REQUEST",
        message: "Confirmá el lote antes de marcar un envío.",
      });
    }

    const item = batch.items.find((row) => row.clientId === params.data.clientId);
    if (!item) {
      return sendError(reply, 404, { error: "NOT_FOUND", message: "No encontramos ese cliente en el lote." });
    }

    if (item.status !== "ENVIADO") {
      try {
        const created = await db.batchItemFollowup.create({
          data: {
            organizationId: organization.id,
            clientId: item.clientId,
            year: batch.period.year,
            month: batch.period.month,
            sentByUserId: user.id,
          },
        });
        await recordAudit(db, {
          organizationId: organization.id,
          actorUserId: user.id,
          action: AUDIT_ACTIONS.BATCH_ITEM_SENT,
          entityType: "batch_item",
          entityId: created.id,
          summary: `Envío marcado para ${item.name}`,
        });
      } catch (error) {
        if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") throw error;
      }
    }

    return loadSimulatedBatch(db, organization.id, instant);
  });
}
