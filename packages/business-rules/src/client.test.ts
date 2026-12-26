import { describe, expect, it } from "vitest";
import { CLIENT_FIELD_MESSAGES, validateClientInput } from "./client.js";

const VALID = { name: "Cliente Ficticio", cuit: "20-12345678-6", preferredPaymentMethod: "QR" };

describe("validateClientInput - alta (requireAll)", () => {
  it("normaliza nombre, CUIT y celular", () => {
    expect(
      validateClientInput(
        { ...VALID, name: "  Cliente Ficticio ", phone: "11 1234-5678", email: "  Cliente@Ficticio.TEST " },
        { requireAll: true },
      ),
    ).toEqual({
      ok: true,
      data: {
        name: "Cliente Ficticio",
        cuit: "20123456786",
        phone: "+5491112345678",
        email: "cliente@ficticio.test",
        preferredPaymentMethod: "QR",
      },
    });
  });

  it("exige nombre, CUIT y medio de pago", () => {
    expect(validateClientInput({}, { requireAll: true })).toEqual({
      ok: false,
      fieldErrors: {
        name: CLIENT_FIELD_MESSAGES.nameRequired,
        cuit: CLIENT_FIELD_MESSAGES.cuitFormat,
        preferredPaymentMethod: CLIENT_FIELD_MESSAGES.paymentMethod,
      },
    });
  });

  it.each([
    [{ name: "x".repeat(201) }, { name: CLIENT_FIELD_MESSAGES.nameTooLong }],
    [{ cuit: "20123456787" }, { cuit: CLIENT_FIELD_MESSAGES.cuitCheckDigit }],
    [{ phone: "1234" }, { phone: CLIENT_FIELD_MESSAGES.phone }],
    [{ email: "sin-arroba" }, { email: CLIENT_FIELD_MESSAGES.email }],
    [{ preferredPaymentMethod: "EFECTIVO" }, { preferredPaymentMethod: CLIENT_FIELD_MESSAGES.paymentMethod }],
  ])("marca el campo inválido %j", (override, fieldErrors) => {
    expect(validateClientInput({ ...VALID, ...override }, { requireAll: true })).toEqual({ ok: false, fieldErrors });
  });

  it("celular vacío o null queda como sin celular", () => {
    expect(validateClientInput({ ...VALID, phone: "  " }, { requireAll: true })).toMatchObject({ data: { phone: null } });
    expect(validateClientInput({ ...VALID, phone: null }, { requireAll: true })).toMatchObject({ data: { phone: null } });
  });

  it("email vacío o null queda como sin email", () => {
    expect(validateClientInput({ ...VALID, email: "  " }, { requireAll: true })).toMatchObject({ data: { email: null } });
    expect(validateClientInput({ ...VALID, email: null }, { requireAll: true })).toMatchObject({ data: { email: null } });
  });
});

describe("validateClientInput - edición parcial", () => {
  it("valida solo los campos enviados", () => {
    expect(validateClientInput({ isActive: false }, { requireAll: false })).toEqual({ ok: true, data: { isActive: false } });
  });

  it("si se envía un campo vacío, igual lo valida", () => {
    expect(validateClientInput({ name: "" }, { requireAll: false })).toEqual({
      ok: false,
      fieldErrors: { name: CLIENT_FIELD_MESSAGES.nameRequired },
    });
  });
});
