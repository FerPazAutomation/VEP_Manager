import { execSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { fileURLToPath } from "node:url";
import { E2E_DATABASE_URL } from "./src/env";

const repoRoot = fileURLToPath(new URL("..", import.meta.url));

/**
 * 1. Aplica migraciones a la base E2E.
 * 2. Genera una contraseña aleatoria para esta corrida (solo en memoria).
 * 3. Siembra usuarios ficticios con esa contraseña. El seed vacía las tablas `_e2e`.
 * Las variables de process.env que se definen acá llegan a los workers de Playwright.
 */
export default function globalSetup() {
  const dbName = new URL(E2E_DATABASE_URL).pathname.slice(1);
  if (!dbName.endsWith("_e2e")) {
    throw new Error(`La base de E2E debe terminar en _e2e (recibido: "${dbName}").`);
  }

  execSync("pnpm db:ensure-test", { cwd: repoRoot, stdio: "pipe" });

  const env = { ...process.env, DATABASE_URL: E2E_DATABASE_URL, APP_ENV: "e2e" };

  execSync("pnpm --filter @vep/database exec prisma migrate deploy", { cwd: repoRoot, env, stdio: "pipe" });

  process.env.E2E_PASSWORD = randomBytes(18).toString("base64url");
  execSync("pnpm --filter @vep/api exec tsx src/scripts/seed-e2e.ts", {
    cwd: repoRoot,
    env: { ...env, E2E_PASSWORD: process.env.E2E_PASSWORD },
    stdio: "pipe",
  });
}
