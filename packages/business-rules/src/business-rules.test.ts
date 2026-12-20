import { describe, expect, it } from "vitest";
import {
  formatCuit,
  instrumentFor,
  maskCuit,
  normalizeArgentineMobile,
  PAYMENT_METHOD_LABELS,
  validateCuit,
} from "./index.js";

// CUITs ficticios calculados con el algoritmo; no corresponden a personas conocidas.
describe("validateCuit", () => {
  it.each([
    ["20123456786", "20123456786"],
    ["20-12345678-6", "20123456786"],
    [" 27 00000001 4 ", "27000000014"],
    ["30-71234567-1", "30712345671"],
    ["20-00000006-0", "20000000060"], // el algoritmo da 11 → dígito 0
  ])("acepta %s y lo normaliza a %s", (input, expected) => {
    expect(validateCuit(input)).toEqual({ ok: true, cuit: expected });
  });

  it.each(["", "2012345678", "201234567861", "20-1234567A-6", "abc"])(
    "rechaza por formato: %j",
    (input) => {
      expect(validateCuit(input)).toEqual({ ok: false, reason: "FORMAT" });
    },
  );

  it("rechaza un dígito verificador incorrecto", () => {
    expect(validateCuit("20123456787")).toEqual({ ok: false, reason: "CHECK_DIGIT" });
  });

  it("rechaza cuando el algoritmo da 10 (no existe dígito válido)", () => {
    for (let d = 0; d <= 9; d++) {
      expect(validateCuit(`2000000001${d}`)).toEqual({ ok: false, reason: "CHECK_DIGIT" });
    }
  });
});

describe("formato y enmascarado de CUIT", () => {
  it("formatea con guiones", () => {
    expect(formatCuit("20123456786")).toBe("20-12345678-6");
  });

  it("enmascara el centro, dejando prefijo, extremos del número y verificador", () => {
    expect(maskCuit("20123456786")).toBe("20-1******8-6");
  });
});

describe("normalizeArgentineMobile", () => {
  it.each([
    ["11 1234-5678", "+5491112345678"],
    ["011 15 1234-5678", "+5491112345678"],
    ["+54 9 11 1234 5678", "+5491112345678"],
    ["0054 9 11 1234 5678", "+5491112345678"],
    ["5491112345678", "+5491112345678"],
    ["(0351) 15 123-4567", "+5493511234567"],
    ["2966 15 12 3456", "+5492966123456"],
    ["11 1512-3456", "+5491115123456"], // número que empieza con 15 sin ser el prefijo
  ])("%s → %s", (input, expected) => {
    expect(normalizeArgentineMobile(input)).toEqual({ ok: true, phone: expected });
  });

  it.each(["", "1234", "11 1234 567", "11 1234 56789 0", "letras"])("rechaza %j", (input) => {
    expect(normalizeArgentineMobile(input)).toEqual({ ok: false });
  });
});

describe("medios de pago (D-008 / D-013)", () => {
  it("usa los nombres que ve la contadora", () => {
    expect(PAYMENT_METHOD_LABELS).toEqual({
      QR: "Pago con QR",
      PAGAR: "PAGAR (Red Link)",
      PAGOMISCUENTAS: "PagoMisCuentas (Banelco)",
    });
  });

  it("QR genera QR; PAGAR y PagoMisCuentas generan VEP", () => {
    expect(instrumentFor("QR")).toBe("QR");
    expect(instrumentFor("PAGAR")).toBe("VEP");
    expect(instrumentFor("PAGOMISCUENTAS")).toBe("VEP");
  });
});
