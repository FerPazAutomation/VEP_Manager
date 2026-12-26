import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import ExcelJS from "exceljs";

export const IMPORT_HEADERS_WITH_CLAVE = ["CLIENTE", "CUIT", "CLAVE", "MEDIO DE PAGO", "TELEFONO"] as const;
export const IMPORT_HEADERS = ["CLIENTE", "CUIT", "MEDIO DE PAGO", "TELEFONO"] as const;
export const IMPORT_HEADERS_WITH_EMAIL = ["CLIENTE", "CUIT", "MEDIO DE PAGO", "TELEFONO", "EMAIL"] as const;

/** Escribe un .xlsx ficticio en un directorio temporal. No incluye claves reales. */
export async function writeImportWorkbook(
  rows: (string | number)[][],
  filename = "clientes.xlsx",
): Promise<string> {
  const dir = mkdtempSync(join(tmpdir(), "vep-import-"));
  const path = join(dir, filename);
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Clientes");
  for (const row of rows) sheet.addRow(row);
  await workbook.xlsx.writeFile(path);
  return path;
}
