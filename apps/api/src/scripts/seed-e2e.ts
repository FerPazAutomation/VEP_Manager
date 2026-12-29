/**
 * Siembra la base de E2E con usuarios y clientes FICTICIOS. La lanza el global setup de Playwright.
 * - Exige APP_ENV=e2e, host local y una base cuyo nombre termine en `_e2e` (vacía sus tablas).
 * - La contraseña llega por E2E_PASSWORD (aleatoria por corrida); no se escribe en archivos.
 */
import { hashPassword } from "../auth/password.js";

const dbUrl = new URL(process.env.DATABASE_URL ?? "postgresql://x/none");
const dbName = dbUrl.pathname.slice(1);
const localHost = dbUrl.hostname === "localhost" || dbUrl.hostname === "127.0.0.1";
if (process.env.APP_ENV !== "e2e" || !dbName.endsWith("_e2e") || !localHost) {
  console.error("seed-e2e requiere APP_ENV=e2e, host local y una base *_e2e. Abortado.");
  process.exit(1);
}

const password = process.env.E2E_PASSWORD;
if (!password) {
  console.error("Falta E2E_PASSWORD.");
  process.exit(1);
}

const { prisma } = await import("@vep/database");

const ORGS = [
  {
    id: "org_e2e_demo",
    name: "Estudio E2E Demo (ficticio)",
    users: [
      { email: "admin@e2e-demo.test", name: "Ana Admin", role: "ORG_ADMIN" as const },
      { email: "contadora@e2e-demo.test", name: "Carla Contadora", role: "ACCOUNTANT" as const },
      { email: "baja@e2e-demo.test", name: "Bruno Baja", role: "ACCOUNTANT" as const, isActive: false },
    ],
    // Debe coincidir con e2e/src/data/clients.ts. CUITs ficticios con dígito verificador válido.
    clients: [
      {
        id: "cli_e2e_almacen",
        name: "Almacén E2E",
        cuit: "20000000028",
        phone: "+5491100000001",
        email: "almacen.e2e@ficticio.test",
        preferredPaymentMethod: "QR" as const,
      },
      { id: "cli_e2e_bicicleteria", name: "Bicicletería E2E", cuit: "27000000014", preferredPaymentMethod: "PAGAR" as const },
      { id: "cli_e2e_cerrajeria", name: "Cerrajería E2E", cuit: "30000000058", preferredPaymentMethod: "PAGOMISCUENTAS" as const, isActive: false },
    ],
  },
  {
    id: "org_e2e_norte",
    name: "Estudio E2E Norte (ficticio)",
    users: [{ email: "contadora@e2e-norte.test", name: "Nora Norte", role: "ACCOUNTANT" as const }],
    clients: [{ id: "cli_e2e_norte", name: "Cliente Norte E2E", cuit: "20000000060", preferredPaymentMethod: "QR" as const }],
  },
];

try {
  await prisma.auditLog.deleteMany();
  await prisma.batchConfirmation.deleteMany();
  await prisma.batchItemFollowup.deleteMany();
  await prisma.client.deleteMany();
  await prisma.invitation.deleteMany();
  await prisma.session.deleteMany();
  await prisma.membership.deleteMany();
  await prisma.user.deleteMany();
  await prisma.organization.deleteMany();

  // Un solo hash para todos: scrypt es lento a propósito y acá no aporta hashear 4 veces.
  const passwordHash = await hashPassword(password);

  for (const org of ORGS) {
    await prisma.organization.create({ data: { id: org.id, name: org.name } });
    for (const u of org.users) {
      await prisma.user.create({
        data: {
          email: u.email,
          name: u.name,
          passwordHash,
          isActive: "isActive" in u ? u.isActive : true,
          memberships: { create: { organizationId: org.id, role: u.role } },
        },
      });
    }
    await prisma.client.createMany({ data: org.clients.map((c) => ({ organizationId: org.id, ...c })) });
  }
  console.log("Base E2E sembrada.");
} finally {
  await prisma.$disconnect();
}
