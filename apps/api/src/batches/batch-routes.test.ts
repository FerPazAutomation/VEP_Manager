import { afterAll, afterEach, beforeEach, describe, expect, it } from "vitest";
import { currentTaxPeriod, formatCuit, taxPeriodLabel } from "@vep/business-rules";
import type { SimulatedBatchResponse } from "@vep/shared";
import {
  buildTestApp,
  createMember,
  createOrg,
  login,
  resetDb,
  TEST_ORIGIN,
  testDb,
  withSession,
} from "../test-support/fixtures.js";

const CUIT_A = "20123456786";
const CUIT_B = "27000000014";
const CUIT_C = "30712345671";
const CUIT_NORTE = "20000000060";

type TestApp = Awaited<ReturnType<typeof buildTestApp>>;
let app: TestApp;
let demoId: string;
let norteId: string;

beforeEach(async () => {
  await resetDb();
  app = await buildTestApp();
  const demo = await createOrg("Estudio Demo (ficticio)");
  const norte = await createOrg("Estudio Norte (ficticio)");
  demoId = demo.id;
  norteId = norte.id;
  await createMember(demo.id, "admin@demo.test", "ORG_ADMIN");
  await createMember(demo.id, "contadora@demo.test", "ACCOUNTANT");
  await createMember(norte.id, "contadora@norte.test", "ACCOUNTANT");
});

afterEach(async () => {
  await app.close();
});

afterAll(async () => {
  await testDb.$disconnect();
});

async function sessionOf(email: string) {
  const { token } = await login(app, email);
  return withSession(token);
}

async function seedClient(
  organizationId: string,
  data: {
    name: string;
    cuit: string;
    phone?: string | null;
    email?: string | null;
    preferredPaymentMethod?: "QR" | "PAGAR" | "PAGOMISCUENTAS";
    isActive?: boolean;
  },
) {
  return testDb.client.create({
    data: {
      organizationId,
      preferredPaymentMethod: "QR",
      ...data,
    },
  });
}

describe("GET /batches/simulated", () => {
  it("sin sesión responde 401", async () => {
    const response = await app.inject({ method: "GET", url: "/batches/simulated", headers: { origin: TEST_ORIGIN } });
    expect(response.statusCode).toBe(401);
  });

  it.each(["admin@demo.test", "contadora@demo.test"])(
    "%s ve el lote simulado del mes con clientes activos y CUIT enmascarado",
    async (email) => {
      await seedClient(demoId, {
        name: "Almacén Ficticio",
        cuit: CUIT_A,
        preferredPaymentMethod: "QR",
        phone: "+5491100000001",
        email: "almacen@ficticio.test",
      });
      await seedClient(demoId, { name: "Bicicletería Ficticia", cuit: CUIT_B, preferredPaymentMethod: "PAGAR" });
      await seedClient(demoId, { name: "Dietética Ficticia", cuit: CUIT_C, preferredPaymentMethod: "PAGOMISCUENTAS" });
      await seedClient(demoId, {
        name: "Cerrajería Inactiva",
        cuit: "20000000028",
        preferredPaymentMethod: "PAGOMISCUENTAS",
        isActive: false,
      });
      await seedClient(norteId, { name: "Cliente del Norte", cuit: CUIT_NORTE, preferredPaymentMethod: "QR" });

      const cookies = await sessionOf(email);
      const response = await app.inject({ method: "GET", url: "/batches/simulated", cookies });
      const body = response.json<SimulatedBatchResponse>();
      const period = currentTaxPeriod(new Date());

      expect(response.statusCode).toBe(200);
      expect(body.simulated).toBe(true);
      expect(body.period).toEqual({ year: period.year, month: period.month, label: taxPeriodLabel(period) });
      expect(body.items.map((item) => item.name)).toEqual([
        "Almacén Ficticio",
        "Bicicletería Ficticia",
        "Dietética Ficticia",
      ]);
      expect(body.items[0]).toMatchObject({
        cuitMasked: "20-1******8-6",
        preferredPaymentMethod: "QR",
        instrument: "QR",
        status: "PENDIENTE",
        contactChannel: "BOTH",
      });
      expect(response.body).not.toContain("+5491100000001");
      expect(response.body).not.toContain("almacen@ficticio.test");
      expect(body.items[1]).toMatchObject({
        preferredPaymentMethod: "PAGAR",
        instrument: "VEP",
        status: "PENDIENTE",
      });
      expect(body.items[2]).toMatchObject({
        preferredPaymentMethod: "PAGOMISCUENTAS",
        instrument: "VEP",
        status: "PENDIENTE",
      });
      expect(body.summary).toEqual({ total: 3, pending: 3, sent: 0 });
      expect(body.confirmation).toBeNull();
      for (const cuit of [CUIT_A, CUIT_B, CUIT_C]) {
        expect(response.body).not.toContain(cuit);
        expect(response.body).not.toContain(formatCuit(cuit));
      }
      expect(response.body).not.toContain("Cerrajería Inactiva");
      expect(response.body).not.toContain("Cliente del Norte");
    },
  );

  it("un estudio no ve el lote de otro", async () => {
    await seedClient(demoId, { name: "Almacén Ficticio", cuit: CUIT_A });
    await seedClient(norteId, { name: "Cliente del Norte", cuit: CUIT_NORTE });

    const cookies = await sessionOf("contadora@norte.test");
    const response = await app.inject({ method: "GET", url: "/batches/simulated", cookies });
    const body = response.json<SimulatedBatchResponse>();

    expect(response.statusCode).toBe(200);
    expect(body.items.map((item) => item.name)).toEqual(["Cliente del Norte"]);
    expect(response.body).not.toContain("Almacén Ficticio");
    expect(response.body).not.toContain(CUIT_A);
  });

  it("ignora un organizationId en la query", async () => {
    await seedClient(demoId, { name: "Almacén Ficticio", cuit: CUIT_A });
    await seedClient(norteId, { name: "Cliente del Norte", cuit: CUIT_NORTE });

    const cookies = await sessionOf("contadora@demo.test");
    const response = await app.inject({
      method: "GET",
      url: `/batches/simulated?organizationId=${norteId}`,
      cookies,
    });

    expect(response.statusCode).toBe(200);
    expect(response.json<SimulatedBatchResponse>().items.map((item) => item.name)).toEqual(["Almacén Ficticio"]);
    expect(response.body).not.toContain(CUIT_NORTE);
  });

  it("sin clientes activos devuelve el lote vacío del mes", async () => {
    const cookies = await sessionOf("contadora@demo.test");
    const response = await app.inject({ method: "GET", url: "/batches/simulated", cookies });
    const body = response.json<SimulatedBatchResponse>();

    expect(response.statusCode).toBe(200);
    expect(body.items).toEqual([]);
    expect(body.summary).toEqual({ total: 0, pending: 0, sent: 0 });
    expect(body.confirmation).toBeNull();
  });

  it("el período del lote sigue el calendario de Buenos Aires al cambiar el mes", async () => {
    await app.close();
    app = await buildTestApp({ now: () => new Date("2026-12-01T02:59:00.000Z") });
    const cookies = await sessionOf("contadora@demo.test");
    const november = await app.inject({ method: "GET", url: "/batches/simulated", cookies });
    expect(november.json<SimulatedBatchResponse>().period).toEqual({
      year: 2026,
      month: 11,
      label: "noviembre 2026",
    });

    await app.close();
    app = await buildTestApp({ now: () => new Date("2026-12-01T03:00:00.000Z") });
    const decemberCookies = await sessionOf("contadora@demo.test");
    const december = await app.inject({ method: "GET", url: "/batches/simulated", cookies: decemberCookies });
    expect(december.json<SimulatedBatchResponse>().period).toEqual({
      year: 2026,
      month: 12,
      label: "diciembre 2026",
    });
  });
});

describe("POST /batches/simulated/confirm", () => {
  it("sin sesión responde 401", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/batches/simulated/confirm",
      headers: { origin: TEST_ORIGIN },
    });
    expect(response.statusCode).toBe(401);
  });

  it.each(["admin@demo.test", "contadora@demo.test"])("%s confirma el lote y queda registrado el OK", async (email) => {
    await seedClient(demoId, { name: "Almacén Ficticio", cuit: CUIT_A });
    const cookies = await sessionOf(email);

    const confirmed = await app.inject({
      method: "POST",
      url: "/batches/simulated/confirm",
      headers: { origin: TEST_ORIGIN },
      cookies,
    });
    const body = confirmed.json<SimulatedBatchResponse>();

    expect(confirmed.statusCode).toBe(200);
    expect(body.confirmation?.confirmedByName).toBe(`Ficticio ${email}`);
    expect(body.items.every((item) => item.status === "PENDIENTE")).toBe(true);
    expect(confirmed.body).not.toContain(CUIT_A);

    const again = await app.inject({ method: "GET", url: "/batches/simulated", cookies });
    expect(again.json<SimulatedBatchResponse>().confirmation?.confirmedByName).toBe(`Ficticio ${email}`);

    const audit = await testDb.auditLog.findMany({ where: { organizationId: demoId, action: "BATCH_CONFIRMED" } });
    expect(audit).toHaveLength(1);
    expect(audit[0]?.summary).toMatch(/^Confirmación del lote /);
  });

  it("confirmar de nuevo el mismo mes no duplica el OK", async () => {
    await seedClient(demoId, { name: "Almacén Ficticio", cuit: CUIT_A });
    const cookies = await sessionOf("contadora@demo.test");
    await app.inject({
      method: "POST",
      url: "/batches/simulated/confirm",
      headers: { origin: TEST_ORIGIN },
      cookies,
    });
    const second = await app.inject({
      method: "POST",
      url: "/batches/simulated/confirm",
      headers: { origin: TEST_ORIGIN },
      cookies,
    });

    expect(second.statusCode).toBe(200);
    expect(await testDb.batchConfirmation.count({ where: { organizationId: demoId } })).toBe(1);
    expect(await testDb.auditLog.count({ where: { organizationId: demoId, action: "BATCH_CONFIRMED" } })).toBe(1);
  });

  it("un estudio no confirma el lote de otro", async () => {
    await seedClient(demoId, { name: "Almacén Ficticio", cuit: CUIT_A });
    await seedClient(norteId, { name: "Cliente del Norte", cuit: CUIT_NORTE });
    const norteCookies = await sessionOf("contadora@norte.test");

    const response = await app.inject({
      method: "POST",
      url: "/batches/simulated/confirm",
      headers: { origin: TEST_ORIGIN },
      cookies: norteCookies,
      payload: { organizationId: demoId },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json<SimulatedBatchResponse>().items.map((item) => item.name)).toEqual(["Cliente del Norte"]);
    expect(await testDb.batchConfirmation.count({ where: { organizationId: demoId } })).toBe(0);
    expect(await testDb.batchConfirmation.count({ where: { organizationId: norteId } })).toBe(1);
  });

  it("sin clientes activos no se puede confirmar", async () => {
    const cookies = await sessionOf("contadora@demo.test");
    const response = await app.inject({
      method: "POST",
      url: "/batches/simulated/confirm",
      headers: { origin: TEST_ORIGIN },
      cookies,
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toMatchObject({ error: "INVALID_REQUEST" });
    expect(await testDb.batchConfirmation.count()).toBe(0);
  });
});

describe("POST /batches/simulated/items/:clientId/sent", () => {
  it("sin sesión responde 401", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/batches/simulated/items/cualquiera/sent",
      headers: { origin: TEST_ORIGIN },
    });
    expect(response.statusCode).toBe(401);
  });

  it("sin confirmar el lote no se puede marcar enviado", async () => {
    const client = await seedClient(demoId, { name: "Almacén Ficticio", cuit: CUIT_A });
    const cookies = await sessionOf("contadora@demo.test");
    const response = await app.inject({
      method: "POST",
      url: `/batches/simulated/items/${client.id}/sent`,
      headers: { origin: TEST_ORIGIN },
      cookies,
    });

    expect(response.statusCode).toBe(400);
    expect(await testDb.batchItemFollowup.count()).toBe(0);
  });

  it.each([
    ["celular y email", { phone: "+5491100000001", email: "almacen@ficticio.test" }, "BOTH"],
    ["solo celular", { phone: "+5491100000001" }, "PHONE"],
    ["solo email", { email: "almacen@ficticio.test" }, "EMAIL"],
    ["sin contacto", {}, "NONE"],
  ] as const)("marca ENVIADO y muestra el canal: %s", async (_title, contact, channel) => {
    const client = await seedClient(demoId, { name: "Almacén Ficticio", cuit: CUIT_A, ...contact });
    const cookies = await sessionOf("contadora@demo.test");
    await app.inject({
      method: "POST",
      url: "/batches/simulated/confirm",
      headers: { origin: TEST_ORIGIN },
      cookies,
    });

    const response = await app.inject({
      method: "POST",
      url: `/batches/simulated/items/${client.id}/sent`,
      headers: { origin: TEST_ORIGIN },
      cookies,
    });
    const body = response.json<SimulatedBatchResponse>();

    expect(response.statusCode).toBe(200);
    expect(body.items[0]).toMatchObject({ status: "ENVIADO", contactChannel: channel });
    expect(body.summary).toEqual({ total: 1, pending: 0, sent: 1 });
    expect(response.body).not.toContain(CUIT_A);
    if (contact.phone) expect(response.body).not.toContain(contact.phone);
    if (contact.email) expect(response.body).not.toContain(contact.email);

    const audit = await testDb.auditLog.findMany({ where: { organizationId: demoId, action: "BATCH_ITEM_SENT" } });
    expect(audit).toHaveLength(1);
    expect(audit[0]?.summary).toBe("Envío marcado para Almacén Ficticio");
  });

  it("marcar de nuevo no duplica el envío", async () => {
    const client = await seedClient(demoId, { name: "Almacén Ficticio", cuit: CUIT_A });
    const cookies = await sessionOf("contadora@demo.test");
    await app.inject({
      method: "POST",
      url: "/batches/simulated/confirm",
      headers: { origin: TEST_ORIGIN },
      cookies,
    });
    await app.inject({
      method: "POST",
      url: `/batches/simulated/items/${client.id}/sent`,
      headers: { origin: TEST_ORIGIN },
      cookies,
    });
    const second = await app.inject({
      method: "POST",
      url: `/batches/simulated/items/${client.id}/sent`,
      headers: { origin: TEST_ORIGIN },
      cookies,
    });

    expect(second.statusCode).toBe(200);
    expect(await testDb.batchItemFollowup.count({ where: { organizationId: demoId } })).toBe(1);
    expect(await testDb.auditLog.count({ where: { organizationId: demoId, action: "BATCH_ITEM_SENT" } })).toBe(1);
  });

  it("un cliente inactivo no se puede marcar enviado", async () => {
    const inactive = await seedClient(demoId, {
      name: "Cerrajería Inactiva",
      cuit: "20000000028",
      isActive: false,
    });
    await seedClient(demoId, { name: "Almacén Ficticio", cuit: CUIT_A });
    const cookies = await sessionOf("contadora@demo.test");
    await app.inject({
      method: "POST",
      url: "/batches/simulated/confirm",
      headers: { origin: TEST_ORIGIN },
      cookies,
    });

    const response = await app.inject({
      method: "POST",
      url: `/batches/simulated/items/${inactive.id}/sent`,
      headers: { origin: TEST_ORIGIN },
      cookies,
    });

    expect(response.statusCode).toBe(404);
    expect(await testDb.batchItemFollowup.count()).toBe(0);
  });

  it("un estudio no marca el envío de un cliente de otro", async () => {
    const demoClient = await seedClient(demoId, { name: "Almacén Ficticio", cuit: CUIT_A });
    await seedClient(norteId, { name: "Cliente del Norte", cuit: CUIT_NORTE });
    const norteCookies = await sessionOf("contadora@norte.test");
    await app.inject({
      method: "POST",
      url: "/batches/simulated/confirm",
      headers: { origin: TEST_ORIGIN },
      cookies: norteCookies,
    });

    const response = await app.inject({
      method: "POST",
      url: `/batches/simulated/items/${demoClient.id}/sent`,
      headers: { origin: TEST_ORIGIN },
      cookies: norteCookies,
    });

    expect(response.statusCode).toBe(404);
    expect(await testDb.batchItemFollowup.count()).toBe(0);
  });
});
