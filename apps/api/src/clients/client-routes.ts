import type { FastifyInstance, FastifyReply } from "fastify";
import { z } from "zod";
import { type ClientFieldErrors, maskCuit, validateClientInput } from "@vep/business-rules";
import { type Client, Prisma, type PrismaClient } from "@vep/database";
import type { ClientDetail, ClientListItem, ClientListResponse } from "@vep/shared";
import { AUDIT_ACTIONS, recordAudit } from "../audit/audit-service.js";
import { authOf, type Guards, sendError } from "../auth/guards.js";
import { ClientBody } from "./client-validation.js";

export type ClientRoutesOptions = { db: PrismaClient; guards: Guards };

const ListQuery = z.object({
  status: z.enum(["active", "inactive", "all"]).default("active"),
});

const IdParams = z.object({ id: z.string().min(1).max(64) });

function toListItem(client: Client): ClientListItem {
  return {
    id: client.id,
    name: client.name,
    cuitMasked: maskCuit(client.cuit),
    phone: client.phone,
    email: client.email,
    preferredPaymentMethod: client.preferredPaymentMethod,
    isActive: client.isActive,
  };
}

function toDetail(client: Client): ClientDetail {
  return {
    id: client.id,
    name: client.name,
    cuit: client.cuit,
    phone: client.phone,
    email: client.email,
    preferredPaymentMethod: client.preferredPaymentMethod,
    isActive: client.isActive,
  };
}

function isUniqueViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

function sendInvalid(reply: FastifyReply, fieldErrors?: ClientFieldErrors) {
  return sendError(reply, 400, {
    error: "INVALID_REQUEST",
    message: "Revisá los datos marcados.",
    ...(fieldErrors ? { fieldErrors } : {}),
  });
}

function sendNotFound(reply: FastifyReply) {
  return sendError(reply, 404, { error: "NOT_FOUND", message: "No encontramos ese cliente." });
}

function sendCuitTaken(reply: FastifyReply) {
  return sendError(reply, 409, {
    error: "CLIENT_CUIT_TAKEN",
    message: "Ya hay un cliente con ese CUIT en el estudio.",
    fieldErrors: { cuit: "Ya hay un cliente con ese CUIT en el estudio." },
  });
}

/**
 * ABM de clientes. ORG_ADMIN y ACCOUNTANT pueden todo (decisión del humano).
 * El estudio sale SIEMPRE de la sesión; un cliente de otro estudio responde 404.
 */
export async function clientRoutes(app: FastifyInstance, options: ClientRoutesOptions) {
  const { db, guards } = options;

  app.get("/clients", { preHandler: guards.requireAuth }, async (request, reply) => {
    const query = ListQuery.safeParse(request.query);
    if (!query.success) return sendInvalid(reply);
    const { organization } = authOf(request);
    const { status } = query.data;

    const clients = await db.client.findMany({
      where: {
        organizationId: organization.id,
        ...(status === "all" ? {} : { isActive: status === "active" }),
      },
      orderBy: { name: "asc" },
    });
    const body: ClientListResponse = { clients: clients.map(toListItem) };
    return body;
  });

  app.get("/clients/:id", { preHandler: guards.requireAuth }, async (request, reply) => {
    const params = IdParams.safeParse(request.params);
    if (!params.success) return sendNotFound(reply);
    const { organization } = authOf(request);

    const client = await db.client.findFirst({ where: { id: params.data.id, organizationId: organization.id } });
    if (!client) return sendNotFound(reply);
    return toDetail(client);
  });

  app.post("/clients", { preHandler: guards.requireAuth }, async (request, reply) => {
    const body = ClientBody.safeParse(request.body);
    if (!body.success) return sendInvalid(reply);
    const validation = validateClientInput(body.data, { requireAll: true });
    if (!validation.ok) return sendInvalid(reply, validation.fieldErrors);
    const { name, cuit, phone, email, preferredPaymentMethod } = validation.data;
    const { organization, user } = authOf(request);

    try {
      const client = await db.client.create({
        data: {
          organizationId: organization.id,
          name: name!,
          cuit: cuit!,
          phone: phone ?? null,
          email: email ?? null,
          preferredPaymentMethod: preferredPaymentMethod!,
        },
      });
      await recordAudit(db, {
        organizationId: organization.id,
        actorUserId: user.id,
        action: AUDIT_ACTIONS.CLIENT_CREATED,
        entityType: "client",
        entityId: client.id,
        summary: `Alta de cliente ${client.name}`,
      });
      return reply.code(201).send(toDetail(client));
    } catch (error) {
      if (isUniqueViolation(error)) return sendCuitTaken(reply);
      throw error;
    }
  });

  app.patch("/clients/:id", { preHandler: guards.requireAuth }, async (request, reply) => {
    const params = IdParams.safeParse(request.params);
    if (!params.success) return sendNotFound(reply);
    const body = ClientBody.safeParse(request.body ?? {});
    if (!body.success) return sendInvalid(reply);
    const validation = validateClientInput(body.data, { requireAll: false });
    if (!validation.ok) return sendInvalid(reply, validation.fieldErrors);
    const { organization, user } = authOf(request);

    const existing = await db.client.findFirst({ where: { id: params.data.id, organizationId: organization.id } });
    if (!existing) return sendNotFound(reply);

    try {
      const updated = await db.client.updateMany({
        where: { id: existing.id, organizationId: organization.id },
        data: validation.data,
      });
      if (updated.count === 0) return sendNotFound(reply);
      const client = await db.client.findFirst({
        where: { id: existing.id, organizationId: organization.id },
      });
      if (!client) return sendNotFound(reply);
      const deactivated = existing.isActive && client.isActive === false;
      const reactivated = !existing.isActive && client.isActive === true;
      await recordAudit(db, {
        organizationId: organization.id,
        actorUserId: user.id,
        action: deactivated
          ? AUDIT_ACTIONS.CLIENT_DEACTIVATED
          : reactivated
            ? AUDIT_ACTIONS.CLIENT_REACTIVATED
            : AUDIT_ACTIONS.CLIENT_UPDATED,
        entityType: "client",
        entityId: client.id,
        summary: deactivated
          ? `Cliente desactivado ${client.name}`
          : reactivated
            ? `Cliente reactivado ${client.name}`
            : `Edición de cliente ${client.name}`,
      });
      return toDetail(client);
    } catch (error) {
      if (isUniqueViolation(error)) return sendCuitTaken(reply);
      throw error;
    }
  });
}
