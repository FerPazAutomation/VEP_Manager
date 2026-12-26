import multipart from "@fastify/multipart";
import type { FastifyInstance } from "fastify";
import { IMPORT_FILE_MESSAGES } from "@vep/business-rules";
import type { PrismaClient } from "@vep/database";
import { AUDIT_ACTIONS, recordAudit } from "../audit/audit-service.js";
import { authOf, type Guards, sendError } from "../auth/guards.js";
import { importClientsForOrganization } from "./client-import.js";
import { IMPORT_MAX_FILE_BYTES, isXlsxFilename, readClientImportWorkbook } from "./xlsx-reader.js";

export type ClientImportRoutesOptions = { db: PrismaClient; guards: Guards };

function sendImportFileError(reply: Parameters<typeof sendError>[0], message: string) {
  return sendError(reply, 400, { error: "INVALID_IMPORT_FILE", message });
}

/**
 * Importa clientes del estudio de la sesión. ORG_ADMIN y ACCOUNTANT, igual que el ABM.
 * La columna CLAVE, si viene, no se lee, no se guarda y no se devuelve.
 */
export async function clientImportRoutes(app: FastifyInstance, options: ClientImportRoutesOptions) {
  const { db, guards } = options;

  await app.register(multipart, {
    limits: { fileSize: IMPORT_MAX_FILE_BYTES, files: 1, fields: 0 },
  });

  app.post("/clients/import", { preHandler: guards.requireAuth }, async (request, reply) => {
    const { organization, user } = authOf(request);

    let file;
    try {
      file = await request.file();
    } catch {
      return sendImportFileError(reply, IMPORT_FILE_MESSAGES.tooLarge);
    }

    if (!file) return sendImportFileError(reply, IMPORT_FILE_MESSAGES.missingFile);
    if (!isXlsxFilename(file.filename)) {
      file.file.resume();
      return sendImportFileError(reply, IMPORT_FILE_MESSAGES.notXlsx);
    }

    let buffer: Buffer;
    try {
      buffer = await file.toBuffer();
    } catch {
      return sendImportFileError(reply, IMPORT_FILE_MESSAGES.tooLarge);
    }

    if (file.file.truncated || buffer.byteLength > IMPORT_MAX_FILE_BYTES) {
      return sendImportFileError(reply, IMPORT_FILE_MESSAGES.tooLarge);
    }

    const parsed = await readClientImportWorkbook(buffer);
    if (!parsed.ok) return sendImportFileError(reply, parsed.message);

    const result = await importClientsForOrganization(db, organization.id, parsed.rows);
    await recordAudit(db, {
      organizationId: organization.id,
      actorUserId: user.id,
      action: AUDIT_ACTIONS.CLIENTS_IMPORTED,
      entityType: "client_import",
      summary: `Importación de clientes: ${result.created} creados, ${result.updated} actualizados, ${result.rejected} rechazados`,
    });
    return result;
  });
}
