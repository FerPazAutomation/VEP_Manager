/**
 * Celular argentino normalizado para WhatsApp: "+549" + código de área + número (10 dígitos).
 * Validación BÁSICA (decisión del humano): limpia formatos comunes y controla el largo.
 * No verifica que el código de área exista. PENDIENTE: validar con casos reales de la contadora.
 *
 * Acepta, por ejemplo: "11 1234-5678", "011 15 1234-5678", "+54 9 11 1234 5678", "2966 15 12 3456".
 */

const NATIONAL_LENGTH = 10;

export type PhoneValidation = { ok: true; phone: string } | { ok: false };

export function normalizeArgentineMobile(input: string): PhoneValidation {
  let digits = input.replace(/\D/g, "");

  if (digits.startsWith("00")) digits = digits.slice(2); // prefijo internacional
  if (digits.startsWith("54")) digits = digits.slice(2); // código de país
  if (digits.startsWith("9") && digits.length === NATIONAL_LENGTH + 1) digits = digits.slice(1); // 9 de celular
  if (digits.startsWith("0")) digits = digits.slice(1); // 0 de larga distancia

  // "15" de celular después del código de área (2, 3 o 4 dígitos).
  if (digits.length === NATIONAL_LENGTH + 2) {
    for (const areaLength of [2, 3, 4]) {
      if (digits.slice(areaLength, areaLength + 2) === "15") {
        digits = digits.slice(0, areaLength) + digits.slice(areaLength + 2);
        break;
      }
    }
  }

  if (digits.length !== NATIONAL_LENGTH) return { ok: false };
  return { ok: true, phone: `+549${digits}` };
}
