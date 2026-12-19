import { afterAll, afterEach, beforeEach, describe, expect, it } from "vitest";
import type { OrganizationMembersResponse } from "@vep/shared";
import {
  buildTestApp,
  createMember,
  createOrg,
  login,
  resetDb,
  testDb,
  withSession,
} from "../test-support/fixtures.js";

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
  await createMember(norte.id, "admin@norte.test", "ORG_ADMIN");
  await createMember(norte.id, "contadora@norte.test", "ACCOUNTANT");
});

afterEach(async () => {
  await app.close();
});

afterAll(async () => {
  await testDb.$disconnect();
});

async function getMembers(email: string, url = "/organization/members") {
  const { token } = await login(app, email);
  return app.inject({ method: "GET", url, cookies: withSession(token) });
}

function emailsOf(body: OrganizationMembersResponse) {
  return body.members.map((m) => m.email).sort();
}

describe("GET /organization/members (rol + aislamiento por estudio)", () => {
  it("sin sesión responde 401", async () => {
    const response = await app.inject({ method: "GET", url: "/organization/members" });
    expect(response.statusCode).toBe(401);
  });

  it("una contadora (ACCOUNTANT) recibe 403", async () => {
    const response = await getMembers("contadora@demo.test");
    expect(response.statusCode).toBe(403);
    expect(response.json()).toMatchObject({ error: "FORBIDDEN" });
  });

  it("el admin del Estudio Demo ve solo miembros del Estudio Demo", async () => {
    const response = await getMembers("admin@demo.test");
    expect(response.statusCode).toBe(200);
    expect(emailsOf(response.json())).toEqual(["admin@demo.test", "contadora@demo.test"]);
  });

  it("el admin del Estudio Norte ve solo miembros del Estudio Norte", async () => {
    const response = await getMembers("admin@norte.test");
    expect(response.statusCode).toBe(200);
    expect(emailsOf(response.json())).toEqual(["admin@norte.test", "contadora@norte.test"]);
  });

  it("ignora un organizationId enviado por el navegador: el tenant sale de la sesión", async () => {
    const response = await getMembers("admin@demo.test", `/organization/members?organizationId=${norteId}`);
    expect(response.statusCode).toBe(200);
    const emails = emailsOf(response.json());
    expect(emails).not.toContain("admin@norte.test");
    expect(emails).toContain("admin@demo.test");
    expect(demoId).not.toBe(norteId);
  });

  it("la respuesta no expone hashes de contraseña", async () => {
    const response = await getMembers("admin@demo.test");
    expect(response.body).not.toContain("scrypt$");
  });
});
