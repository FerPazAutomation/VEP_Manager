/**
 * Seed de datos FICTICIOS para desarrollo local.
 * - Solo corre con APP_ENV=local.
 * - Genera contraseñas aleatorias y las muestra UNA vez en la terminal; no se guardan en ningún archivo.
 * - Re-ejecutarlo rota las contraseñas y cierra las sesiones de estos usuarios.
 * - Los clientes demo se crean o se restauran a sus valores originales (por estudio + CUIT).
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
type DemoClient = {
  name: string;
  cuit: string;
  phone?: string;
  email?: string;
  preferredPaymentMethod: "QR" | "PAGAR" | "PAGOMISCUENTAS";
  isActive?: boolean;
};
type DemoOrg = { id: string; name: string; users: DemoUser[]; clients: DemoClient[] };

// CUITs ficticios: válidos por dígito verificador pero con números bajos, para no coincidir
// con contribuyentes reales conocidos. PENDIENTE: confirmar que no corresponden a personas reales.

const DEMO_ORGS: DemoOrg[] = [
  {
    id: "org_demo_estudio",
    name: "Estudio Demo SRL (ficticio)",
    users: [
      { email: "admin@estudio-demo.test", name: "Admin Demo", role: "ORG_ADMIN" },
      { email: "contadora@estudio-demo.test", name: "Contadora Demo", role: "ACCOUNTANT" },
    ],
    clients: [
      {
        name: "Almacén La Esquina (ficticio)",
        cuit: "20000000028",
        phone: "+5491100000001",
        email: "almacen.esquina@ficticio.test",
        preferredPaymentMethod: "QR",
      },
      { name: "Bicicletería Rueda Libre (ficticio)", cuit: "20000000060", preferredPaymentMethod: "PAGAR" },
      { name: "Carpintería Don Pino (ficticio)", cuit: "20000000109", phone: "+5493510000002", preferredPaymentMethod: "PAGOMISCUENTAS" },
      { name: "Dietética Semillas (ficticio)", cuit: "27000000014", preferredPaymentMethod: "QR" },
      { name: "Estética Brillo (ficticio)", cuit: "27000000057", phone: "+5492610000003", preferredPaymentMethod: "PAGAR" },
      { name: "Ferretería El Tornillo (ficticio)", cuit: "27000000103", preferredPaymentMethod: "QR" },
      { name: "Gimnasio Fuerza (ficticio)", cuit: "30000000058", preferredPaymentMethod: "PAGOMISCUENTAS" },
      { name: "Heladería Polar (ficticio)", cuit: "30000000090", phone: "+5492230000004", preferredPaymentMethod: "QR" },
      { name: "Imprenta Tinta Fresca (ficticio)", cuit: "30000000139", preferredPaymentMethod: "PAGAR", isActive: false },
      { name: "Jardín Verde (ficticio)", cuit: "20000000141", preferredPaymentMethod: "QR", isActive: false },
    ],
  },
  {
    id: "org_demo_norte",
    name: "Estudio Norte (ficticio)",
    users: [{ email: "contadora@estudio-norte.test", name: "Contadora Norte", role: "ACCOUNTANT" }],
    clients: [
      // Mismo CUIT que un cliente del Estudio Demo: el CUIT es único por estudio, no global.
      { name: "Almacén del Norte (ficticio)", cuit: "20000000028", preferredPaymentMethod: "PAGAR" },
      { name: "Kiosco Norteño (ficticio)", cuit: "27000000154", preferredPaymentMethod: "QR" },
    ],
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

    for (const client of org.clients) {
      const data = {
        name: client.name,
        phone: client.phone ?? null,
        email: client.email ?? null,
        preferredPaymentMethod: client.preferredPaymentMethod,
        isActive: client.isActive ?? true,
      };
      await prisma.client.upsert({
        where: { organizationId_cuit: { organizationId: org.id, cuit: client.cuit } },
        create: { organizationId: org.id, cuit: client.cuit, ...data },
        update: data,
      });
    }
  }

  console.log("\nUsuarios ficticios listos (contraseñas válidas hasta el próximo seed):\n");
  console.table(credentials);
  console.log("No copies estas contraseñas a archivos, tickets ni commits.\n");
} finally {
  await prisma.$disconnect();
}
