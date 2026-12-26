import { describe, expect, it } from "vitest";
import { CLIENT_EMAIL_MAX_LENGTH, normalizeClientEmail } from "./email.js";

describe("normalizeClientEmail", () => {
  it.each([
    ["cliente@ficticio.test", "cliente@ficticio.test"],
    ["  Cliente@Ficticio.TEST  ", "cliente@ficticio.test"],
    ["nombre.apellido+vep@estudio.test", "nombre.apellido+vep@estudio.test"],
  ])("acepta %s y lo normaliza a %s", (input, expected) => {
    expect(normalizeClientEmail(input)).toEqual({ ok: true, email: expected });
  });

  it.each(["", "   ", "sin-arroba", "a@b", "a @b.test", "@ficticio.test", "cliente@"])("rechaza %j", (input) => {
    expect(normalizeClientEmail(input)).toEqual({ ok: false });
  });

  it("rechaza un email más largo que el máximo", () => {
    const local = "a".repeat(CLIENT_EMAIL_MAX_LENGTH);
    expect(normalizeClientEmail(`${local}@ficticio.test`)).toEqual({ ok: false });
  });
});
