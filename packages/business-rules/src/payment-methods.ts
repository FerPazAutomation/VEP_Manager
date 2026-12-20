/**
 * Medios de pago usados por el estudio (D-008) y qué instrumento generan (D-013).
 * Los nombres visibles son los que usa la pantalla de ARCA / la contadora.
 */
export const PAYMENT_METHODS = ["QR", "PAGAR", "PAGOMISCUENTAS"] as const;

export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export type PaymentInstrument = "QR" | "VEP";

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  QR: "Pago con QR",
  PAGAR: "PAGAR (Red Link)",
  PAGOMISCUENTAS: "PagoMisCuentas (Banelco)",
};

const INSTRUMENT_BY_METHOD: Record<PaymentMethod, PaymentInstrument> = {
  QR: "QR",
  PAGAR: "VEP",
  PAGOMISCUENTAS: "VEP",
};

export function instrumentFor(method: PaymentMethod): PaymentInstrument {
  return INSTRUMENT_BY_METHOD[method];
}
