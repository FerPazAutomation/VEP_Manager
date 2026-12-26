import type { FastifyInstance } from "fastify";
import { currentTaxPeriod, instrumentFor, maskCuit, taxPeriodLabel } from "@vep/business-rules";
import type { PrismaClient } from "@vep/database";
import type { SimulatedBatchResponse } from "@vep/shared";
import { authOf, type Guards } from "../auth/guards.js";

export type BatchRoutesOptions = {
  db: PrismaClient;
  guards: Guards;
  /** Reloj inyectable para tests del período. Por defecto, ahora. */
  now?: () => Date;
};

/**
 * Lote simulado del mes corriente. No conecta ARCA ni pide claves fiscales.
 * El estudio sale de la sesión. Solo clientes activos.
 */
export async function batchRoutes(app: FastifyInstance, options: BatchRoutesOptions) {
  const { db, guards } = options;
  const now = options.now ?? (() => new Date());

  app.get("/batches/simulated", { preHandler: guards.requireAuth }, async (request) => {
    const { organization } = authOf(request);
    const period = currentTaxPeriod(now());
    const clients = await db.client.findMany({
      where: { organizationId: organization.id, isActive: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true, cuit: true, preferredPaymentMethod: true },
    });

    const items = clients.map((client) => ({
      clientId: client.id,
      name: client.name,
      cuitMasked: maskCuit(client.cuit),
      preferredPaymentMethod: client.preferredPaymentMethod,
      instrument: instrumentFor(client.preferredPaymentMethod),
      status: "PENDIENTE" as const,
    }));

    const body: SimulatedBatchResponse = {
      simulated: true,
      period: { year: period.year, month: period.month, label: taxPeriodLabel(period) },
      items,
      summary: { total: items.length, pending: items.length },
    };
    return body;
  });
}
