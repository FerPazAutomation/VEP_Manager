import { afterAll, afterEach, beforeEach, describe, expect, it } from "vitest";
import type { CreateInvitationResponse, InvitationPreviewResponse } from "@vep/shared";
import { SESSION_COOKIE } from "../auth/guards.js";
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
});

afterEach(async () => {
  await app.close();
});

afterAll(async () => {
  await testDb.$disconnect();
});

async function adminCookies(email = "admin@demo.test") {
  const { token } = await login(app, email);
  return withSession(token);
}

async function invite(
  cookies: Record<string, string>,
  payload: object = { email: "nueva@demo.test", name: "Nueva Contadora", role: "ACCOUNTANT" },
) {
  return app.inject({
    method: "POST",
    url: "/organization/invitations",
    headers: { origin: TEST_ORIGIN },
    cookies,
    payload,
  });
}

describe("invitaciones de miembros", () => {
  it("sin sesión responde 401", async () => {
    const response = await app.inject({ method: "GET", url: "/organization/invitations" });
    expect(response.statusCode).toBe(401);
  });

  it("una contadora recibe 403 al invitar", async () => {
    const cookies = await adminCookies("contadora@demo.test");
    const response = await invite(cookies);
    expect(response.statusCode).toBe(403);
  });

  it("el admin crea una invitación y el token no queda en claro en la base", async () => {
    const cookies = await adminCookies();
    const response = await invite(cookies);
    expect(response.statusCode).toBe(201);
    const body = response.json() as CreateInvitationResponse;
    expect(body.invitation).toMatchObject({ email: "nueva@demo.test", role: "ACCOUNTANT", status: "pending" });
    expect(body.token.length).toBeGreaterThan(20);

    const stored = await testDb.invitation.findMany({ where: { organizationId: demoId } });
    expect(stored).toHaveLength(1);
    expect(stored[0]?.tokenHash).not.toBe(body.token);
    expect(JSON.stringify(stored)).not.toContain(body.token);
  });

  it("el admin de Norte no ve ni revoca invitaciones de Demo", async () => {
    const created = await invite(await adminCookies());
    const invitationId = (created.json() as CreateInvitationResponse).invitation.id;

    const norteCookies = await adminCookies("admin@norte.test");
    const list = await app.inject({ method: "GET", url: "/organization/invitations", cookies: norteCookies });
    expect(list.json().invitations).toEqual([]);

    const revoke = await app.inject({
      method: "POST",
      url: `/organization/invitations/${invitationId}/revoke`,
      headers: { origin: TEST_ORIGIN },
      cookies: norteCookies,
    });
    expect(revoke.statusCode).toBe(404);
  });

  it("no invita a alguien que ya es miembro", async () => {
    const response = await invite(await adminCookies(), {
      email: "contadora@demo.test",
      name: "Carla",
      role: "ACCOUNTANT",
    });
    expect(response.statusCode).toBe(409);
    expect(response.json()).toMatchObject({ error: "MEMBER_ALREADY" });
  });

  it("aceptar crea el usuario, abre sesión en ese estudio y el enlace deja de servir", async () => {
    const created = await invite(await adminCookies());
    const { token } = created.json() as CreateInvitationResponse;

    const preview = await app.inject({ method: "GET", url: `/auth/invitations/${token}` });
    expect(preview.statusCode).toBe(200);
    expect(preview.json() as InvitationPreviewResponse).toMatchObject({
      email: "nueva@demo.test",
      organizationName: "Estudio Demo (ficticio)",
      accountExists: false,
    });

    const accepted = await app.inject({
      method: "POST",
      url: "/auth/invitations/accept",
      headers: { origin: TEST_ORIGIN },
      payload: { token, password: "clave-nueva-ficticia" },
    });
    expect(accepted.statusCode).toBe(200);
    expect(accepted.json()).toMatchObject({
      user: { email: "nueva@demo.test" },
      organization: { id: demoId, name: "Estudio Demo (ficticio)" },
      role: "ACCOUNTANT",
    });
    expect(accepted.cookies.find((c) => c.name === SESSION_COOKIE)?.httpOnly).toBe(true);

    const reuse = await app.inject({
      method: "POST",
      url: "/auth/invitations/accept",
      headers: { origin: TEST_ORIGIN },
      payload: { token, password: "clave-nueva-ficticia" },
    });
    expect(reuse.statusCode).toBe(404);

    const me = await login(app, "nueva@demo.test", "clave-nueva-ficticia");
    expect(me.response.statusCode).toBe(200);
  });

  it("si el email ya tiene cuenta, pide la contraseña actual y suma la membresía", async () => {
    await createMember(norteId, "compartida@demo.test", "ACCOUNTANT");
    const created = await invite(await adminCookies(), {
      email: "compartida@demo.test",
      name: "Persona Compartida",
      role: "ACCOUNTANT",
    });
    const { token } = created.json() as CreateInvitationResponse;

    const preview = await app.inject({ method: "GET", url: `/auth/invitations/${token}` });
    expect(preview.json()).toMatchObject({ accountExists: true });

    const wrong = await app.inject({
      method: "POST",
      url: "/auth/invitations/accept",
      headers: { origin: TEST_ORIGIN },
      payload: { token, password: "no-es-la-clave" },
    });
    expect(wrong.statusCode).toBe(401);

    const accepted = await app.inject({
      method: "POST",
      url: "/auth/invitations/accept",
      headers: { origin: TEST_ORIGIN },
      payload: { token, password: TEST_PASSWORD },
    });
    expect(accepted.statusCode).toBe(200);
    expect(accepted.json()).toMatchObject({ organization: { id: demoId }, role: "ACCOUNTANT" });

    const memberships = await testDb.membership.findMany({
      where: { user: { email: "compartida@demo.test" } },
    });
    expect(memberships).toHaveLength(2);
  });

  it("revocar invalida el enlace", async () => {
    const cookies = await adminCookies();
    const created = await invite(cookies);
    const body = created.json() as CreateInvitationResponse;
    const revoke = await app.inject({
      method: "POST",
      url: `/organization/invitations/${body.invitation.id}/revoke`,
      headers: { origin: TEST_ORIGIN },
      cookies,
    });
    expect(revoke.statusCode).toBe(204);

    const preview = await app.inject({ method: "GET", url: `/auth/invitations/${body.token}` });
    expect(preview.statusCode).toBe(404);
  });

  it("ignora organizationId enviado por el navegador", async () => {
    const response = await invite(await adminCookies(), {
      email: "otra@demo.test",
      name: "Otra",
      role: "ACCOUNTANT",
      organizationId: norteId,
    });
    expect(response.statusCode).toBe(201);
    const stored = await testDb.invitation.findFirst({ where: { email: "otra@demo.test" } });
    expect(stored?.organizationId).toBe(demoId);
  });
});
