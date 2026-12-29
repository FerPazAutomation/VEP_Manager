/** Canal previsto para avisar al cliente. No incluye el celular ni el email. */
export type ContactChannel = "PHONE" | "EMAIL" | "BOTH" | "NONE";

export const CONTACT_CHANNEL_LABELS: Record<ContactChannel, string> = {
  PHONE: "Celular",
  EMAIL: "Email",
  BOTH: "Celular y email",
  NONE: "Sin contacto",
};

export function contactChannelFor(phone: string | null | undefined, email: string | null | undefined): ContactChannel {
  const hasPhone = Boolean(phone);
  const hasEmail = Boolean(email);
  if (hasPhone && hasEmail) return "BOTH";
  if (hasPhone) return "PHONE";
  if (hasEmail) return "EMAIL";
  return "NONE";
}
