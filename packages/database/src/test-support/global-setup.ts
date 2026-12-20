import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { getTestDatabaseUrl } from "./test-db.js";

/**
 * Aplica migraciones pendientes a la base de tests (no destructivo).
 * Cada archivo de test limpia sus propias tablas en beforeEach.
 */
export default function setup() {
  const packageRoot = fileURLToPath(new URL("../..", import.meta.url));
  const repoRoot = fileURLToPath(new URL("../../../..", import.meta.url));
  execSync("pnpm db:ensure-test", { cwd: repoRoot, stdio: "pipe" });
  execSync("pnpm exec prisma migrate deploy", {
    cwd: packageRoot,
    env: { ...process.env, DATABASE_URL: getTestDatabaseUrl() },
    stdio: "pipe",
  });
}
