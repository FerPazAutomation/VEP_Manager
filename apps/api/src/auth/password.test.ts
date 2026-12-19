import { describe, expect, it } from "vitest";
import {
  DEFAULT_SCRYPT_PARAMS,
  generateRandomPassword,
  hashPassword,
  MIN_PASSWORD_LENGTH,
  verifyPassword,
} from "./password.js";

// Parámetros bajos solo para que los tests sean rápidos; producción usa DEFAULT_SCRYPT_PARAMS.
const FAST = { N: 2 ** 10, r: 8, p: 1 };
const PASSWORD = "contraseña-ficticia-123";

describe("hashPassword / verifyPassword", () => {
  it("verifica la contraseña correcta", async () => {
    const hash = await hashPassword(PASSWORD, FAST);
    expect(await verifyPassword(PASSWORD, hash)).toBe(true);
  });

  it("rechaza una contraseña incorrecta", async () => {
    const hash = await hashPassword(PASSWORD, FAST);
    expect(await verifyPassword("otra-contraseña-456", hash)).toBe(false);
  });

  it("no guarda la contraseña en claro y usa sal distinta cada vez", async () => {
    const a = await hashPassword(PASSWORD, FAST);
    const b = await hashPassword(PASSWORD, FAST);
    expect(a).not.toContain(PASSWORD);
    expect(a).not.toBe(b);
  });

  it("embebe algoritmo y parámetros en el hash", async () => {
    const hash = await hashPassword(PASSWORD, FAST);
    expect(hash.split("$").slice(0, 4)).toEqual(["scrypt", "1024", "8", "1"]);
  });

  it("funciona con los parámetros por defecto (OWASP)", async () => {
    const hash = await hashPassword(PASSWORD);
    expect(hash.startsWith(`scrypt$${DEFAULT_SCRYPT_PARAMS.N}$`)).toBe(true);
    expect(await verifyPassword(PASSWORD, hash)).toBe(true);
  });

  it("rechaza contraseñas demasiado cortas", async () => {
    await expect(hashPassword("a".repeat(MIN_PASSWORD_LENGTH - 1), FAST)).rejects.toThrow();
  });

  it.each(["", "texto-plano", "bcrypt$1$2$3$4$5", "scrypt$x$8$1$abc$def", "scrypt$1024$8$1$abc$corto"])(
    "devuelve false (sin lanzar) ante hash malformado: %s",
    async (bad) => {
      expect(await verifyPassword(PASSWORD, bad)).toBe(false);
    },
  );
});

describe("generateRandomPassword", () => {
  it("genera contraseñas largas y distintas", () => {
    const a = generateRandomPassword();
    expect(a.length).toBeGreaterThanOrEqual(MIN_PASSWORD_LENGTH);
    expect(a).not.toBe(generateRandomPassword());
  });
});
