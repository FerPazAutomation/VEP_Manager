import ExcelJS from "exceljs";
import {
  IMPORT_FILE_MESSAGES,
  mapImportHeaders,
  type ImportRowInput,
} from "@vep/business-rules";

export const IMPORT_MAX_FILE_BYTES = 1_048_576;
export const IMPORT_MAX_DATA_ROWS = 1_000;

export type XlsxReadResult =
  | { ok: true; rows: ImportRowInput[] }
  | { ok: false; message: string };

function cellToPlainString(value: ExcelJS.CellValue): string {
  if (value == null) return "";
  if (typeof value === "string") return value;
  if (typeof value === "number") return Number.isInteger(value) ? String(value) : String(value);
  if (typeof value === "boolean") return value ? "true" : "false";
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "object") {
    if ("richText" in value && Array.isArray(value.richText)) {
      return value.richText.map((part) => part.text).join("");
    }
    if ("result" in value) return cellToPlainString(value.result as ExcelJS.CellValue);
    if ("text" in value && typeof value.text === "string") return value.text;
  }
  return "";
}

function rowValues(row: ExcelJS.Row, columnCount: number): string[] {
  const values: string[] = [];
  for (let i = 1; i <= columnCount; i++) {
    values.push(cellToPlainString(row.getCell(i).value));
  }
  return values;
}

function usedColumnCount(sheet: ExcelJS.Worksheet): number {
  return Math.max(sheet.columnCount, 6);
}

/**
 * Lee solo la primera hoja. Nunca devuelve el contenido de CLAVE:
 * el mapa de encabezados omite esa columna.
 */
export async function readClientImportWorkbook(buffer: Buffer): Promise<XlsxReadResult> {
  const workbook = new ExcelJS.Workbook();
  try {
    await workbook.xlsx.load(buffer);
  } catch {
    return { ok: false, message: IMPORT_FILE_MESSAGES.unreadable };
  }

  const sheet = workbook.worksheets[0];
  if (!sheet || sheet.rowCount === 0) return { ok: false, message: IMPORT_FILE_MESSAGES.emptySheet };

  const headerRow = sheet.getRow(1);
  const headers = rowValues(headerRow, usedColumnCount(sheet));
  if (headers.every((header) => header.trim() === "")) {
    return { ok: false, message: IMPORT_FILE_MESSAGES.emptySheet };
  }

  const columns = mapImportHeaders(headers);
  if (!columns) return { ok: false, message: IMPORT_FILE_MESSAGES.badHeaders };

  const lastRow = sheet.rowCount;
  const rows: ImportRowInput[] = [];
  let lastNonEmpty = 1;

  for (let excelRow = 2; excelRow <= lastRow; excelRow++) {
    const row = sheet.getRow(excelRow);
    const cliente = cellToPlainString(row.getCell(columns.cliente + 1).value);
    const cuit = cellToPlainString(row.getCell(columns.cuit + 1).value);
    const medioDePago = cellToPlainString(row.getCell(columns.medioDePago + 1).value);
    const telefono = cellToPlainString(row.getCell(columns.telefono + 1).value);
    const email = columns.email === null ? "" : cellToPlainString(row.getCell(columns.email + 1).value);
    rows.push({ excelRow, cliente, cuit, medioDePago, telefono, email });
    if (cliente.trim() || cuit.trim() || medioDePago.trim() || telefono.trim() || email.trim()) {
      lastNonEmpty = excelRow;
    }
  }

  const dataRows = rows.filter((row) => row.excelRow <= lastNonEmpty);
  if (dataRows.length > IMPORT_MAX_DATA_ROWS) {
    return { ok: false, message: IMPORT_FILE_MESSAGES.tooLarge };
  }

  return { ok: true, rows: dataRows };
}

export function isXlsxFilename(filename: string | undefined): boolean {
  return (filename ?? "").toLowerCase().endsWith(".xlsx");
}
