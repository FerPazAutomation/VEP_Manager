import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const repoRoot = fileURLToPath(new URL("..", import.meta.url));
const DATABASES = ["vep_manager_test", "vep_manager_e2e"];

function psql(sql) {
  return execSync(`docker compose exec -T postgres psql -U vep -d vep_manager -tAc ${JSON.stringify(sql)}`, {
    cwd: repoRoot,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  }).trim();
}

for (const name of DATABASES) {
  const exists = psql(`SELECT 1 FROM pg_database WHERE datname = '${name}'`);
  if (exists === "1") continue;
  execSync(`docker compose exec -T postgres psql -U vep -d vep_manager -c "CREATE DATABASE ${name}"`, {
    cwd: repoRoot,
    stdio: "inherit",
  });
  console.log(`Creada base ${name}.`);
}
