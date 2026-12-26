import { validateCuit } from "./cuit.js";
import { CLIENT_EMAIL_MAX_LENGTH, normalizeClientEmail } from "./email.js";
import { PAYMENT_METHODS, type PaymentMethod } from "./payment-methods.js";
import { normalizeArgentineMobile } from "./phone.js";

/**
 * Validación de los datos de un cliente, compartida por la API y el formulario web
 * para que ambos muestren exactamente los mismos mensajes.
 */

export const CLIENT_NAME_MAX_LENGTH = 200;

export const CLIENT_FIELD_MESSAGES = {
  nameRequired: "Ingresá el nombre o la razón social.",
  nameTooLong: `El nombre puede tener hasta ${CLIENT_NAME_MAX_LENGTH} caracteres.`,
  cuitFormat: "El CUIT debe tener 11 números (podés escribirlo con o sin guiones).",
  cuitCheckDigit: "El CUIT no es válido: revisá los números.",
  phone: "Ingresá un celular argentino con código de área, por ejemplo 11 1234-5678.",
  email: "Ingresá un email válido, por ejemplo cliente@ficticio.test.",
  paymentMethod: "Elegí un medio de pago.",
} as const;

export type ClientInput = {
  name?: string;
  cuit?: string;
  phone?: string | null;
  email?: string | null;
  preferredPaymentMethod?: string;
  isActive?: boolean;
};

export type ClientData = {
  name?: string;
  cuit?: string;
  phone?: string | null;
  email?: string | null;
  preferredPaymentMethod?: PaymentMethod;
  isActive?: boolean;
};

export type ClientFieldErrors = Partial<
  Record<"name" | "cuit" | "phone" | "email" | "preferredPaymentMethod", string>
>;

export type ClientValidation = { ok: true; data: ClientData } | { ok: false; fieldErrors: ClientFieldErrors };

function isPaymentMethod(value: string): value is PaymentMethod {
  return (PAYMENT_METHODS as readonly string[]).includes(value);
}

/**
 * Valida y normaliza. Con `requireAll` (alta) exige nombre, CUIT y medio de pago;
 * sin él (edición) valida solo los campos presentes. Celular vacío = sin celular (null).
 */
export function validateClientInput(input: ClientInput, { requireAll }: { requireAll: boolean }): ClientValidation {
  const data: ClientData = {};
  const fieldErrors: ClientFieldErrors = {};

  if (input.name !== undefined || requireAll) {
    const name = (input.name ?? "").trim();
    if (!name) fieldErrors.name = CLIENT_FIELD_MESSAGES.nameRequired;
    else if (name.length > CLIENT_NAME_MAX_LENGTH) fieldErrors.name = CLIENT_FIELD_MESSAGES.nameTooLong;
    else data.name = name;
  }

  if (input.cuit !== undefined || requireAll) {
    const result = validateCuit(input.cuit ?? "");
    if (result.ok) data.cuit = result.cuit;
    else
      fieldErrors.cuit =
        result.reason === "FORMAT" ? CLIENT_FIELD_MESSAGES.cuitFormat : CLIENT_FIELD_MESSAGES.cuitCheckDigit;
  }

  if (input.phone !== undefined) {
    const raw = (input.phone ?? "").trim();
    if (!raw) data.phone = null;
    else {
      const result = normalizeArgentineMobile(raw);
      if (result.ok) data.phone = result.phone;
      else fieldErrors.phone = CLIENT_FIELD_MESSAGES.phone;
    }
  }

  if (input.email !== undefined) {
    const raw = (input.email ?? "").trim();
    if (!raw) data.email = null;
    else if (raw.length > CLIENT_EMAIL_MAX_LENGTH) fieldErrors.email = CLIENT_FIELD_MESSAGES.email;
    else {
      const result = normalizeClientEmail(raw);
      if (result.ok) data.email = result.email;
      else fieldErrors.email = CLIENT_FIELD_MESSAGES.email;
    }
  }

  if (input.preferredPaymentMethod !== undefined || requireAll) {
    const method = input.preferredPaymentMethod ?? "";
    if (isPaymentMethod(method)) data.preferredPaymentMethod = method;
    else fieldErrors.preferredPaymentMethod = CLIENT_FIELD_MESSAGES.paymentMethod;
  }

  if (input.isActive !== undefined) data.isActive = input.isActive;

  return Object.keys(fieldErrors).length > 0 ? { ok: false, fieldErrors } : { ok: true, data };
}
