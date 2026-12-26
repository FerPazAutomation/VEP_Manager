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
  data: { name: string; cuit: string; preferredPaymentMethod?: "QR" | "PAGAR" | "PAGOMISCUENTAS"; isActive?: boolean },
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
      await seedClient(demoId, { name: "Almacén Ficticio", cuit: CUIT_A, preferredPaymentMethod: "QR" });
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
      });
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
      expect(body.summary).toEqual({ total: 3, pending: 3 });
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
    expect(body.summary).toEqual({ total: 0, pending: 0 });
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
