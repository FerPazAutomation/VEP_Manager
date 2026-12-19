/**
 * Seed de datos FICTICIOS para desarrollo local.
 * - Solo corre con APP_ENV=local.
 * - Genera contraseñas aleatorias y las muestra UNA vez en la terminal; no se guardan en ningún archivo.
 * - Re-ejecutarlo rota las contraseñas y cierra las sesiones de estos usuarios.
 */
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { generateRandomPassword, hashPassword } from "../auth/password.js";

const rootEnv = fileURLToPath(new URL("../../../../.env", import.meta.url));
if (existsSync(rootEnv)) process.loadEnvFile(rootEnv);

if (process.env.APP_ENV !== "local") {
  console.error("seed-demo solo corre con APP_ENV=local. Abortado.");
  process.exit(1);
}

const { prisma } = await import("@vep/database");

type DemoUser = { email: string; name: string; role: "ORG_ADMIN" | "ACCOUNTANT" };
type DemoOrg = { id: string; name: string; users: DemoUser[] };

const DEMO_ORGS: DemoOrg[] = [
  {
    id: "org_demo_estudio",
    name: "Estudio Demo SRL (ficticio)",
    users: [
      { email: "admin@estudio-demo.test", name: "Admin Demo", role: "ORG_ADMIN" },
      { email: "contadora@estudio-demo.test", name: "Contadora Demo", role: "ACCOUNTANT" },
    ],
  },
  {
    id: "org_demo_norte",
    name: "Estudio Norte (ficticio)",
    users: [{ email: "contadora@estudio-norte.test", name: "Contadora Norte", role: "ACCOUNTANT" }],
  },
];

const credentials: { org: string; email: string; role: string; password: string }[] = [];

try {
  for (const org of DEMO_ORGS) {
    await prisma.organization.upsert({
      where: { id: org.id },
      create: { id: org.id, name: org.name },
      update: { name: org.name },
    });

    for (const demo of org.users) {
      const password = generateRandomPassword();
      const passwordHash = await hashPassword(password);

      const user = await prisma.user.upsert({
        where: { email: demo.email },
        create: { email: demo.email, name: demo.name, passwordHash },
        update: { name: demo.name, passwordHash, isActive: true },
      });

      const membership = await prisma.membership.upsert({
        where: { userId_organizationId: { userId: user.id, organizationId: org.id } },
        create: { userId: user.id, organizationId: org.id, role: demo.role },
        update: { role: demo.role },
      });

      await prisma.session.deleteMany({ where: { membershipId: membership.id } });

      credentials.push({ org: org.name, email: demo.email, role: demo.role, password });
    }
  }

  console.log("\nUsuarios ficticios listos (contraseñas válidas hasta el próximo seed):\n");
  console.table(credentials);
  console.log("No copies estas contraseñas a archivos, tickets ni commits.\n");
} finally {
  await prisma.$disconnect();
}
