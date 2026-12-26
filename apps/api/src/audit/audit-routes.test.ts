import { afterAll, afterEach, beforeEach, describe, expect, it } from "vitest";
import type { AuditListResponse, CreateClientRequest, CreateInvitationResponse } from "@vep/shared";
import { sanitizeAuditSummary } from "./audit-service.js";
import {
  buildTestApp,
  createMember,
  createOrg,
  login,
  resetDb,
  TEST_ORIGIN,
  TEST_PASSWORD,
  testDb,
  withSession,
} from "../test-support/fixtures.js";

const CUIT_A = "20123456786";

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

function validClient(): CreateClientRequest {
  return { name: "Cliente Ficticio SRL", cuit: CUIT_A, preferredPaymentMethod: "QR" };
}

describe("GET /audit", () => {
  it("sin sesión responde 401", async () => {
    const response = await app.inject({ method: "GET", url: "/audit", headers: { origin: TEST_ORIGIN } });
    expect(response.statusCode).toBe(401);
  });

  it("un cambio de cliente deja un registro del estudio, sin CUIT completo ni secretos", async () => {
    const cookies = await sessionOf("contadora@demo.test");
    const created = await app.inject({
      method: "POST",
      url: "/clients",
      headers: { origin: TEST_ORIGIN },
      cookies,
      payload: validClient(),
    });
    expect(created.statusCode).toBe(201);

    const response = await app.inject({ method: "GET", url: "/audit", cookies });
    const body = response.json<AuditListResponse>();

    expect(response.statusCode).toBe(200);
    expect(body.events.some((event) => event.summary === "Alta de cliente Cliente Ficticio SRL")).toBe(true);
    expect(body.events.some((event) => event.summary === "Inicio de sesión")).toBe(true);
    expect(response.body).not.toContain(CUIT_A);
    expect(response.body).not.toContain(TEST_PASSWORD);
    expect(response.body.toLowerCase()).not.toContain("password");
    expect(response.body).not.toContain("token");
  });

  it("un estudio no lee la auditoría de otro", async () => {
    const demoCookies = await sessionOf("contadora@demo.test");
    await app.inject({
      method: "POST",
      url: "/clients",
      headers: { origin: TEST_ORIGIN },
      cookies: demoCookies,
      payload: validClient(),
    });

    const norteCookies = await sessionOf("contadora@norte.test");
    const response = await app.inject({ method: "GET", url: "/audit", cookies: norteCookies });
    const body = response.json<AuditListResponse>();

    expect(response.statusCode).toBe(200);
    expect(body.events.every((event) => event.summary !== "Alta de cliente Cliente Ficticio SRL")).toBe(true);
    expect(response.body).not.toContain("Cliente Ficticio SRL");
  });

  it("enmascara un CUIT de 11 dígitos si aparece en el resumen", () => {
    expect(sanitizeAuditSummary("Alta de cliente 20123456786")).toBe("Alta de cliente 20-1******8-6");
  });

  it("crear una invitación deja rastro sin el token", async () => {
    const cookies = await sessionOf("admin@demo.test");
    const created = await app.inject({
      method: "POST",
      url: "/organization/invitations",
      headers: { origin: TEST_ORIGIN },
      cookies,
      payload: { email: "nueva@demo.test", name: "Nueva Contadora", role: "ACCOUNTANT" },
    });
    expect(created.statusCode).toBe(201);
    const token = created.json<CreateInvitationResponse>().token;

    const response = await app.inject({ method: "GET", url: "/audit", cookies });
    expect(response.json<AuditListResponse>().events.some((event) => event.summary === "Invitación creada para Nueva Contadora")).toBe(
      true,
    );
    expect(response.body).not.toContain(token);
  });

  it("ignora un organizationId en la query", async () => {
    await testDb.auditLog.create({
      data: {
        organizationId: norteId,
        action: "CLIENT_CREATED",
        entityType: "client",
        summary: "Alta de cliente del Norte",
      },
    });
    const cookies = await sessionOf("admin@demo.test");
    const response = await app.inject({
      method: "GET",
      url: `/audit?organizationId=${norteId}`,
      cookies,
    });

    expect(response.statusCode).toBe(200);
    expect(response.body).not.toContain("Alta de cliente del Norte");
  });
});
