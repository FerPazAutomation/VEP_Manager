import { describe, expect, it } from "vitest";
import { currentTaxPeriod, taxPeriodLabel } from "./tax-period.js";

describe("período del lote mensual (D-002 / D-003)", () => {
  it("el 1 de diciembre a las 00:00 en Buenos Aires ya es el mes nuevo", () => {
    // 2026-12-01 03:00 UTC = 00:00 en America/Argentina/Buenos_Aires (UTC-3).
    expect(currentTaxPeriod(new Date("2026-12-01T03:00:00.000Z"))).toEqual({ year: 2026, month: 12 });
  });

  it("un minuto antes del 1 de diciembre en Buenos Aires sigue siendo noviembre", () => {
    expect(currentTaxPeriod(new Date("2026-12-01T02:59:00.000Z"))).toEqual({ year: 2026, month: 11 });
  });

  it("etiqueta el período en castellano", () => {
    expect(taxPeriodLabel({ year: 2026, month: 12 })).toBe("diciembre 2026");
  });

  it("el cambio de año en Buenos Aires pasa de diciembre a enero", () => {
    expect(currentTaxPeriod(new Date("2027-01-01T02:59:00.000Z"))).toEqual({ year: 2026, month: 12 });
    expect(currentTaxPeriod(new Date("2027-01-01T03:00:00.000Z"))).toEqual({ year: 2027, month: 1 });
  });
});
