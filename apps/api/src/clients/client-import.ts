import { prepareImportRows, type ImportRowInput } from "@vep/business-rules";
import type { PrismaClient } from "@vep/database";
import type { ClientImportResponse } from "@vep/shared";

/**
 * Crea o actualiza clientes del estudio de la sesión.
 * Si TELEFONO o EMAIL vienen vacíos en una actualización, se conserva el valor que ya tenía.
 * Un cliente inactivo se actualiza y sigue inactivo.
 */
export async function importClientsForOrganization(
  db: PrismaClient,
  organizationId: string,
  rows: ImportRowInput[],
): Promise<ClientImportResponse> {
  const prepared = prepareImportRows(rows);
  const rejections: ClientImportResponse["rejections"] = [];
  let created = 0;
  let updated = 0;

  for (const row of prepared) {
    if (row.action === "reject") {
      rejections.push({ row: row.excelRow, reason: row.reason });
      continue;
    }

    const existing = await db.client.findFirst({
      where: { organizationId, cuit: row.data.cuit },
    });

    if (!existing) {
      await db.client.create({
        data: {
          organizationId,
          name: row.data.name,
          cuit: row.data.cuit,
          phone: row.data.phone,
          email: row.data.email,
          preferredPaymentMethod: row.data.preferredPaymentMethod,
        },
      });
      created += 1;
      continue;
    }

    await db.client.updateMany({
      where: { id: existing.id, organizationId },
      data: {
        name: row.data.name,
        preferredPaymentMethod: row.data.preferredPaymentMethod,
        ...(row.phoneProvided ? { phone: row.data.phone } : {}),
        ...(row.emailProvided ? { email: row.data.email } : {}),
      },
    });
    updated += 1;
  }

  return {
    created,
    updated,
    imported: created + updated,
    rejected: rejections.length,
    rejections,
  };
}
