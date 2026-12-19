import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

const rootEnv = fileURLToPath(new URL("../../../.env", import.meta.url));
if (existsSync(rootEnv)) process.loadEnvFile(rootEnv);

// Import dinámico: Prisma tiene que ver DATABASE_URL ya cargada.
const { buildApp } = await import("./app.js");

const port = Number(process.env.API_PORT ?? 3001);

const app = await buildApp();

try {
  await app.listen({ port, host: "127.0.0.1" });
  console.log(`API listening on http://127.0.0.1:${port}`);
} catch (error) {
  console.error(error);
  process.exit(1);
}
