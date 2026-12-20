import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

const rootEnv = fileURLToPath(new URL("../../.env", import.meta.url));
if (existsSync(rootEnv)) process.loadEnvFile(rootEnv);

/** Ambiente E2E aislado: puertos y base propios, para no chocar con `pnpm start:local`. */
export const E2E_API_PORT = 3101;
export const E2E_WEB_PORT = 4421;

export const E2E_API_URL = `http://127.0.0.1:${E2E_API_PORT}`;
export const E2E_WEB_URL = `http://localhost:${E2E_WEB_PORT}`;

export const E2E_DATABASE_URL =
  process.env.DATABASE_URL_E2E ?? "postgresql://vep:vep_local_only@localhost:5434/vep_manager_e2e";

/** Contraseña de los usuarios ficticios. La genera global-setup en cada corrida. */
export function e2ePassword(): string {
  const password = process.env.E2E_PASSWORD;
  if (!password) throw new Error("E2E_PASSWORD no está definida: ¿corrió global-setup?");
  return password;
}
