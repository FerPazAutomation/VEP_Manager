import { CLIENT_FIELD_MESSAGES, validateClientInput } from "./client.js";
import type { PaymentMethod } from "./payment-methods.js";

/**
 * Importación de clientes desde el Excel de VEP Manager (D-010, D-026, D-028).
 * Encabezados de la primera hoja. CLAVE es opcional: si viene, se ignora y nunca se lee como dato.
 * EMAIL es opcional y, si viene, va después de TELEFONO. Columnas extra a la derecha se ignoran.
 */

export const IMPORT_REQUIRED_HEADERS = ["CLIENTE", "CUIT", "MEDIO DE PAGO", "TELEFONO"] as const;
export const IMPORT_CLAVE_HEADER = "CLAVE";
export const IMPORT_EMAIL_HEADER = "EMAIL";

export const IMPORT_FILE_MESSAGES = {
  notXlsx: "El archivo tiene que ser un Excel .xlsx.",
  emptySheet: "La primera hoja está vacía.",
  badHeaders:
    "Los encabezados no coinciden. Usá CLIENTE, CUIT, MEDIO DE PAGO y TELEFONO, en ese orden. CLAVE es opcional y, si viene, se ignora. EMAIL es opcional y va después de TELEFONO.",
  unreadable: "No pudimos leer el Excel. Probá con la plantilla de VEP Manager.",
  tooLarge: "El archivo es demasiado grande.",
  missingFile: "Elegí un archivo Excel .xlsx.",
} as const;

export const IMPORT_ROW_MESSAGES = {
  empty: "La fila está vacía.",
  payment: "El medio de pago debe ser QR, LINK o BANELCO.",
  duplicateInFile: "El CUIT se repite en el archivo.",
} as const;

export type ImportHeaderMap = {
  cliente: number;
  cuit: number;
  medioDePago: number;
  telefono: number;
  email: number | null;
};

export type ImportRowInput = {
  excelRow: number;
  cliente: string;
  cuit: string;
  medioDePago: string;
  telefono: string;
  email: string;
};

export type PreparedImportRow =
  | { excelRow: number; action: "reject"; reason: string }
  | {
      excelRow: number;
      action: "upsert";
      phoneProvided: boolean;
      emailProvided: boolean;
      data: {
        name: string;
        cuit: string;
        phone: string | null;
        email: string | null;
        preferredPaymentMethod: PaymentMethod;
      };
    };

const PAYMENT_FROM_EXCEL: Record<string, PaymentMethod> = {
  QR: "QR",
  LINK: "PAGAR",
  BANELCO: "PAGOMISCUENTAS",
};

/** Recorta espacios; mayúsculas exactas. " QR " vale; "qr" no. */
export function mapImportPaymentMethod(raw: string): PaymentMethod | null {
  return PAYMENT_FROM_EXCEL[raw.trim()] ?? null;
}

/**
 * Acepta los encabezados requeridos en orden. CLAVE puede ir entre CUIT y MEDIO DE PAGO.
 * EMAIL, si viene, va inmediatamente después de TELEFONO. Columnas extra a la derecha no invalidan el archivo.
 */
export function mapImportHeaders(rawHeaders: string[]): ImportHeaderMap | null {
  const headers = rawHeaders.map((header) => header.trim());
  while (headers.length > 0 && headers[headers.length - 1] === "") headers.pop();

  const withClave =
    headers[0] === "CLIENTE" &&
    headers[1] === "CUIT" &&
    headers[2] === IMPORT_CLAVE_HEADER &&
    headers[3] === "MEDIO DE PAGO" &&
    headers[4] === "TELEFONO";
  const withoutClave =
    headers[0] === "CLIENTE" && headers[1] === "CUIT" && headers[2] === "MEDIO DE PAGO" && headers[3] === "TELEFONO";

  if (!withClave && !withoutClave) return null;

  const telefono = withClave ? 4 : 3;
  const email = headers[telefono + 1] === IMPORT_EMAIL_HEADER ? telefono + 1 : null;
  return {
    cliente: 0,
    cuit: 1,
    medioDePago: withClave ? 3 : 2,
    telefono,
    email,
  };
}

function isEmptyImportRow(row: ImportRowInput): boolean {
  return (
    !row.cliente.trim() && !row.cuit.trim() && !row.medioDePago.trim() && !row.telefono.trim() && !row.email.trim()
  );
}

function rejectReasons(row: ImportRowInput): string[] {
  if (isEmptyImportRow(row)) return [IMPORT_ROW_MESSAGES.empty];

  const reasons: string[] = [];
  const payment = mapImportPaymentMethod(row.medioDePago);
  const validation = validateClientInput(
    {
      name: row.cliente,
      cuit: row.cuit,
      phone: row.telefono,
      email: row.email,
      preferredPaymentMethod: payment ?? "",
    },
    { requireAll: true },
  );

  if (!validation.ok) {
    if (validation.fieldErrors.name) reasons.push(validation.fieldErrors.name);
    if (validation.fieldErrors.cuit) reasons.push(validation.fieldErrors.cuit);
    if (validation.fieldErrors.preferredPaymentMethod) reasons.push(IMPORT_ROW_MESSAGES.payment);
    if (validation.fieldErrors.phone) reasons.push(validation.fieldErrors.phone);
    if (validation.fieldErrors.email) reasons.push(validation.fieldErrors.email);
  }

  return reasons;
}

/**
 * Valida filas ya leídas (sin CLAVE). La primera fila válida de un CUIT queda lista para
 * crear o actualizar; las siguientes del mismo CUIT se rechazan por duplicado.
 */
export function prepareImportRows(rows: ImportRowInput[]): PreparedImportRow[] {
  const seenValidCuits = new Set<string>();
  const prepared: PreparedImportRow[] = [];

  for (const row of rows) {
    const reasons = rejectReasons(row);
    if (reasons.length > 0) {
      prepared.push({ excelRow: row.excelRow, action: "reject", reason: reasons.join(" ") });
      continue;
    }

    const payment = mapImportPaymentMethod(row.medioDePago)!;
    const validation = validateClientInput(
      {
        name: row.cliente,
        cuit: row.cuit,
        phone: row.telefono,
        email: row.email,
        preferredPaymentMethod: payment,
      },
      { requireAll: true },
    );
    if (!validation.ok) {
      prepared.push({
        excelRow: row.excelRow,
        action: "reject",
        reason: CLIENT_FIELD_MESSAGES.paymentMethod,
      });
      continue;
    }

    const cuit = validation.data.cuit!;
    if (seenValidCuits.has(cuit)) {
      prepared.push({ excelRow: row.excelRow, action: "reject", reason: IMPORT_ROW_MESSAGES.duplicateInFile });
      continue;
    }
    seenValidCuits.add(cuit);

    const phoneProvided = row.telefono.trim() !== "";
    const emailProvided = row.email.trim() !== "";
    prepared.push({
      excelRow: row.excelRow,
      action: "upsert",
      phoneProvided,
      emailProvided,
      data: {
        name: validation.data.name!,
        cuit,
        phone: phoneProvided ? (validation.data.phone ?? null) : null,
        email: emailProvided ? (validation.data.email ?? null) : null,
        preferredPaymentMethod: payment,
      },
    });
  }

  return prepared;
}
