import { createHash, randomBytes } from "node:crypto";

/** 32 bytes aleatorios (256 bits): imposible de adivinar por fuerza bruta. Va solo en la cookie. */
export function generateSessionToken(): string {
  return randomBytes(32).toString("base64url");
}

/**
 * Lo que se guarda en la base. SHA-256 alcanza (no hace falta scrypt) porque el token ya es
 * aleatorio de 256 bits; scrypt sirve para contraseñas elegidas por humanos.
 */
export function hashSessionToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
