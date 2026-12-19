import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

const DEFAULT_TEST_URL = "postgresql://vep:vep_local_only@localhost:5434/vep_manager_test";

/**
 * URL de la base de tests. Exige que el nombre termine en `_test` para que un
 * `migrate reset` nunca pueda apuntar por error a la base de desarrollo.
 */
export function getTestDatabaseUrl(): string {
  const rootEnv = fileURLToPath(new URL("../../../../.env", import.meta.url));
  if (existsSync(rootEnv)) process.loadEnvFile(rootEnv);

  const url = process.env.DATABASE_URL_TEST ?? DEFAULT_TEST_URL;
  const dbName = new URL(url).pathname.replace(/^\//, "");
  if (!dbName.endsWith("_test")) {
    throw new Error(`DATABASE_URL_TEST debe apuntar a una base *_test (recibido: "${dbName}").`);
  }
  return url;
}
