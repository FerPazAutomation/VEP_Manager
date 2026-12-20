/**
 * Reglas de CUIT.
 * - Formato: 11 dígitos (se aceptan guiones y espacios al escribir).
 * - Dígito verificador: algoritmo público módulo 11.
 *   PENDIENTE DE CONFIRMAR con la contadora que alcanza con esta validación.
 * - No se valida el prefijo (20, 23, 27, 30...): regla no confirmada.
 */

const WEIGHTS = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2];

/** Deja solo dígitos. "20-12345678-9" → "20123456789". */
export function normalizeCuit(input: string): string {
  return input.replace(/[\s-]/g, "");
}

/** Dígito verificador esperado para los primeros 10 dígitos, o null si el algoritmo da 10 (inválido). */
export function cuitCheckDigit(firstTenDigits: string): number | null {
  const sum = WEIGHTS.reduce((acc, weight, i) => acc + weight * Number(firstTenDigits[i]), 0);
  const result = 11 - (sum % 11);
  if (result === 11) return 0;
  if (result === 10) return null;
  return result;
}

export type CuitValidation = { ok: true; cuit: string } | { ok: false; reason: "FORMAT" | "CHECK_DIGIT" };

export function validateCuit(input: string): CuitValidation {
  const cuit = normalizeCuit(input);
  if (!/^\d{11}$/.test(cuit)) return { ok: false, reason: "FORMAT" };
  const expected = cuitCheckDigit(cuit.slice(0, 10));
  if (expected === null || expected !== Number(cuit[10])) return { ok: false, reason: "CHECK_DIGIT" };
  return { ok: true, cuit };
}

/** "20123456789" → "20-12345678-9" */
export function formatCuit(cuit: string): string {
  return `${cuit.slice(0, 2)}-${cuit.slice(2, 10)}-${cuit.slice(10)}`;
}

/** Enmascarado para listas, estilo ARCA: "20123456789" → "20-1******8-9". */
export function maskCuit(cuit: string): string {
  const body = cuit.slice(2, 10);
  return `${cuit.slice(0, 2)}-${body[0]}${"*".repeat(6)}${body[7]}-${cuit.slice(10)}`;
}
