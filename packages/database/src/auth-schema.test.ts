import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { Prisma, PrismaClient } from "@prisma/client";
import { getTestDatabaseUrl } from "./test-support/test-db.js";

const db = new PrismaClient({ datasourceUrl: getTestDatabaseUrl() });

const FAKE_HASH = "scrypt$1024$8$1$ficticio$ficticio";

async function createUser(email: string) {
  return db.user.create({ data: { email, name: "Usuario Ficticio", passwordHash: FAKE_HASH } });
}

function expectPrismaCode(error: unknown, code: string) {
  expect(error).toBeInstanceOf(Prisma.PrismaClientKnownRequestError);
  expect((error as Prisma.PrismaClientKnownRequestError).code).toBe(code);
}

beforeEach(async () => {
  await db.auditLog.deleteMany();
  await db.batchConfirmation.deleteMany();
  await db.batchItemFollowup.deleteMany();
  await db.client.deleteMany();
  await db.invitation.deleteMany();
  await db.session.deleteMany();
  await db.membership.deleteMany();
  await db.user.deleteMany();
  await db.organization.deleteMany();
});

afterAll(async () => {
  await db.$disconnect();
});

describe("users", () => {
  it("no permite dos usuarios con el mismo email", async () => {
    await createUser("repetido@ejemplo.test");
    const error = await createUser("repetido@ejemplo.test").catch((e: unknown) => e);
    expectPrismaCode(error, "P2002");
  });

  it("nuevos usuarios quedan activos por defecto", async () => {
    const user = await createUser("activo@ejemplo.test");
    expect(user.isActive).toBe(true);
  });
});

describe("memberships", () => {
  it("un usuario tiene como máximo una membresía por organización", async () => {
    const org = await db.organization.create({ data: { name: "Org Ficticia" } });
    const user = await createUser("uno@ejemplo.test");
    await db.membership.create({ data: { userId: user.id, organizationId: org.id, role: "ACCOUNTANT" } });

    const error = await db.membership
      .create({ data: { userId: user.id, organizationId: org.id, role: "ORG_ADMIN" } })
      .catch((e: unknown) => e);
    expectPrismaCode(error, "P2002");
  });

  it("un usuario puede pertenecer a varias organizaciones", async () => {
    const [a, b] = await Promise.all([
      db.organization.create({ data: { name: "Org A" } }),
      db.organization.create({ data: { name: "Org B" } }),
    ]);
    const user = await createUser("multi@ejemplo.test");
    await db.membership.create({ data: { userId: user.id, organizationId: a.id, role: "ACCOUNTANT" } });
    await db.membership.create({ data: { userId: user.id, organizationId: b.id, role: "ORG_ADMIN" } });

    expect(await db.membership.count({ where: { userId: user.id } })).toBe(2);
  });

  it("no se puede borrar una organización que tiene miembros", async () => {
    const org = await db.organization.create({ data: { name: "Org Con Miembros" } });
    const user = await createUser("miembro@ejemplo.test");
    await db.membership.create({ data: { userId: user.id, organizationId: org.id, role: "ACCOUNTANT" } });

    const error = await db.organization.delete({ where: { id: org.id } }).catch((e: unknown) => e);
    expectPrismaCode(error, "P2003");
  });
});

describe("sessions", () => {
  async function createSession(tokenHash: string) {
    const org = await db.organization.create({ data: { name: "Org Sesiones" } });
    const user = await createUser(`${tokenHash}@ejemplo.test`);
    const membership = await db.membership.create({
      data: { userId: user.id, organizationId: org.id, role: "ACCOUNTANT" },
    });
    const session = await db.session.create({
      data: { tokenHash, membershipId: membership.id, expiresAt: new Date(Date.now() + 60_000) },
    });
    return { membership, session };
  }

  it("el hash del token es único", async () => {
    const { membership } = await createSession("hash-a");
    const error = await db.session
      .create({ data: { tokenHash: "hash-a", membershipId: membership.id, expiresAt: new Date() } })
      .catch((e: unknown) => e);
    expectPrismaCode(error, "P2002");
  });

  it("quitar la membresía elimina sus sesiones (pierde acceso al instante)", async () => {
    const { membership, session } = await createSession("hash-b");
    await db.membership.delete({ where: { id: membership.id } });
    expect(await db.session.findUnique({ where: { id: session.id } })).toBeNull();
  });
});

describe("clients", () => {
  async function createOrg(name: string) {
    return db.organization.create({ data: { name } });
  }

  it("el mismo CUIT no puede repetirse dentro de un estudio", async () => {
    const org = await createOrg("Org CUIT");
    await db.client.create({
      data: { organizationId: org.id, name: "Uno", cuit: "20123456786", preferredPaymentMethod: "QR" },
    });
    const error = await db.client
      .create({
        data: { organizationId: org.id, name: "Dos", cuit: "20123456786", preferredPaymentMethod: "PAGAR" },
      })
      .catch((e: unknown) => e);
    expectPrismaCode(error, "P2002");
  });

  it("el mismo CUIT puede existir en otro estudio", async () => {
    const [a, b] = await Promise.all([createOrg("Org A"), createOrg("Org B")]);
    await db.client.create({
      data: { organizationId: a.id, name: "De A", cuit: "20123456786", preferredPaymentMethod: "QR" },
    });
    const other = await db.client.create({
      data: { organizationId: b.id, name: "De B", cuit: "20123456786", preferredPaymentMethod: "QR" },
    });
    expect(other.organizationId).toBe(b.id);
  });

  it("no se puede borrar una organización que tiene clientes", async () => {
    const org = await createOrg("Org Con Clientes");
    await db.client.create({
      data: { organizationId: org.id, name: "Cliente", cuit: "20123456786", preferredPaymentMethod: "QR" },
    });
    const error = await db.organization.delete({ where: { id: org.id } }).catch((e: unknown) => e);
    expectPrismaCode(error, "P2003");
  });

  it("la tabla de clientes no tiene columna de clave fiscal", async () => {
    const columns = await db.$queryRaw<{ column_name: string }[]>`
      SELECT column_name FROM information_schema.columns WHERE table_name = 'clients'
    `;
    const names = columns.map((c) => c.column_name);
    expect(names).toEqual(
      expect.arrayContaining([
        "id",
        "organization_id",
        "name",
        "cuit",
        "phone",
        "email",
        "preferred_payment_method",
        "is_active",
      ]),
    );
    expect(names.join(" ")).not.toMatch(/clave|fiscal|password|secret/i);
  });

  it("la tabla de invitaciones guarda solo el hash del token", async () => {
    const columns = await db.$queryRaw<{ column_name: string }[]>`
      SELECT column_name FROM information_schema.columns WHERE table_name = 'invitations'
    `;
    const names = columns.map((c) => c.column_name);
    expect(names).toEqual(expect.arrayContaining(["token_hash", "email", "organization_id", "expires_at"]));
    expect(names).not.toContain("token");
  });
});
