import { randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from "node:crypto";

/**
 * Hash de contraseñas del SaaS con scrypt (nativo de Node, sin dependencias).
 * Formato: scrypt$N$r$p$<sal base64url>$<hash base64url>
 * Los parámetros viajan en el hash para poder subirlos en el futuro sin invalidar hashes viejos.
 */

const ALGORITHM = "scrypt";
const KEY_LENGTH = 64;
const SALT_BYTES = 16;

/** Parámetros recomendados por OWASP para scrypt (N=2^17, r=8, p=1). */
export const DEFAULT_SCRYPT_PARAMS = { N: 2 ** 17, r: 8, p: 1 } as const;

export type ScryptParams = { N: number; r: number; p: number };

export const MIN_PASSWORD_LENGTH = 12;
export const MAX_PASSWORD_LENGTH = 256;

function deriveKey(password: string, salt: Buffer, params: ScryptParams): Promise<Buffer> {
  const options: ScryptOptions = {
    N: params.N,
    r: params.r,
    p: params.p,
    // scrypt usa ~128 * N * r bytes; el límite por defecto de Node (32 MiB) no alcanza para N=2^17.
    maxmem: 256 * params.N * params.r,
  };
  return new Promise((resolve, reject) => {
    scrypt(password, salt, KEY_LENGTH, options, (error, key) => {
      if (error) reject(error);
      else resolve(key);
    });
  });
}

export async function hashPassword(
  password: string,
  params: ScryptParams = DEFAULT_SCRYPT_PARAMS,
): Promise<string> {
  if (password.length < MIN_PASSWORD_LENGTH || password.length > MAX_PASSWORD_LENGTH) {
    throw new Error(
      `La contraseña debe tener entre ${MIN_PASSWORD_LENGTH} y ${MAX_PASSWORD_LENGTH} caracteres.`,
    );
  }
  const salt = randomBytes(SALT_BYTES);
  const key = await deriveKey(password, salt, params);
  return [
    ALGORITHM,
    params.N,
    params.r,
    params.p,
    salt.toString("base64url"),
    key.toString("base64url"),
  ].join("$");
}

/** Devuelve false ante cualquier hash malformado: nunca lanza por input del usuario. */
export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const parts = storedHash.split("$");
  if (parts.length !== 6 || parts[0] !== ALGORITHM) return false;

  const [, n, r, p, saltB64, keyB64] = parts;
  const params = { N: Number(n), r: Number(r), p: Number(p) };
  if (![params.N, params.r, params.p].every((v) => Number.isInteger(v) && v > 0)) return false;
  if (password.length > MAX_PASSWORD_LENGTH) return false;

  const salt = Buffer.from(saltB64, "base64url");
  const expected = Buffer.from(keyB64, "base64url");
  if (expected.length !== KEY_LENGTH) return false;

  const actual = await deriveKey(password, salt, params);
  return timingSafeEqual(actual, expected);
}

/** Contraseña aleatoria para usuarios ficticios del seed (se muestra una vez, no se persiste). */
export function generateRandomPassword(): string {
  return randomBytes(18).toString("base64url");
}
