/**
 * Email de contacto del cliente. Validación básica: recorta, pasa a minúsculas
 * y exige un formato simple (texto @ dominio con punto). No verifica que el buzón exista.
 */

export const CLIENT_EMAIL_MAX_LENGTH = 254;

export type EmailValidation = { ok: true; email: string } | { ok: false };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeClientEmail(input: string): EmailValidation {
  const email = input.trim().toLowerCase();
  if (!email || email.length > CLIENT_EMAIL_MAX_LENGTH) return { ok: false };
  if (!EMAIL_PATTERN.test(email)) return { ok: false };
  return { ok: true, email };
}
