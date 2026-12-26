/**
 * Período operativo del lote mensual (D-002, D-003).
 * El mes corriente se toma en America/Argentina/Buenos_Aires.
 * PENDIENTE DE CONFIRMAR: el calendario de feriados (D-024 / VEP-010) no entra acá.
 */

export const OPERATIVE_TIME_ZONE = "America/Argentina/Buenos_Aires";

export type TaxPeriod = {
  year: number;
  /** Mes 1–12. */
  month: number;
};

const MONTH_NAMES = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
] as const;

/** Año y mes calendario del instante dado, en la zona operativa del estudio. */
export function currentTaxPeriod(now: Date = new Date(), timeZone = OPERATIVE_TIME_ZONE): TaxPeriod {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "numeric",
  }).formatToParts(now);
  const year = Number(parts.find((part) => part.type === "year")?.value);
  const month = Number(parts.find((part) => part.type === "month")?.value);
  return { year, month };
}

export function taxPeriodLabel(period: TaxPeriod): string {
  const name = MONTH_NAMES[period.month - 1];
  return name ? `${name} ${period.year}` : `${period.month}/${period.year}`;
}
