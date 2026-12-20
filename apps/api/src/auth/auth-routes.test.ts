import { afterAll, afterEach, beforeEach, describe, expect, it } from "vitest";
import { hashSessionToken } from "./token.js";
import { SESSION_COOKIE } from "./guards.js";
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

type TestApp = Awaited<ReturnType<typeof buildTestApp>>;
let app: TestApp;

beforeEach(async () => {
  await resetDb();
  app = await buildTestApp();
});

afterEach(async () => {
  await app.close();
});

afterAll(async () => {
  await testDb.$disconnect();
});

async function setupAccountant() {
  const org = await createOrg("Estudio Ficticio");
  const { user, membership } = await createMember(org.id, "contadora@ficticio.test", "ACCOUNTANT");
  return { org, user, membership };
}

describe("POST /auth/login", () => {
  it("con credenciales válidas devuelve identidad y una cookie HttpOnly SameSite=Lax", async () => {
    const { org } = await setupAccountant();
    const { response, token } = await login(app, "contadora@ficticio.test");

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      user: { email: "contadora@ficticio.test" },
      organization: { id: org.id, name: "Estudio Ficticio" },
      role: "ACCOUNTANT",
    });
    const cookie = response.cookies.find((c) => c.name === SESSION_COOKIE);
    expect(cookie).toMatchObject({ httpOnly: true, sameSite: "Lax", path: "/" });
    expect(cookie?.secure).toBeFalsy();
    expect(token).toBeTruthy();
    expect(response.headers["cache-control"]).toBe("no-store");
  });

  it("la respuesta nunca incluye el hash de la contraseña", async () => {
    await setupAccountant();
    const { response } = await login(app, "contadora@ficticio.test");
    expect(response.body).not.toContain("scrypt$");
    expect(response.body).not.toContain("passwordHash");
  });

  it("guarda en la base solo el hash del token, no el token", async () => {
    await setupAccountant();
    const { token } = await login(app, "contadora@ficticio.test");

    const sessions = await testDb.session.findMany();
    expect(sessions).toHaveLength(1);
    expect(sessions[0].tokenHash).toBe(hashSessionToken(token!));
    expect(sessions[0].tokenHash).not.toBe(token);
  });

  it("acepta el email con mayúsculas y espacios", async () => {
    await setupAccountant();
    const { response } = await login(app, "  Contadora@Ficticio.TEST ");
    expect(response.statusCode).toBe(200);
  });

  it("contraseña incorrecta y email inexistente dan exactamente la misma respuesta", async () => {
    await setupAccountant();
    const wrongPassword = await login(app, "contadora@ficticio.test", "otra-contraseña-incorrecta");
    const unknownEmail = await login(app, "nadie@ficticio.test");

    expect(wrongPassword.response.statusCode).toBe(401);
    expect(unknownEmail.response.statusCode).toBe(401);
    expect(wrongPassword.response.json()).toEqual(unknownEmail.response.json());
    expect(wrongPassword.response.json()).toMatchObject({ error: "INVALID_CREDENTIALS" });
    expect(wrongPassword.token).toBeFalsy();
  });

  it("rechaza usuarios desactivados con el mismo error genérico", async () => {
    const org = await createOrg("Estudio Ficticio");
    await createMember(org.id, "baja@ficticio.test", "ACCOUNTANT", { isActive: false });
    const { response } = await login(app, "baja@ficticio.test");
    expect(response.statusCode).toBe(401);
    expect(response.json()).toMatchObject({ error: "INVALID_CREDENTIALS" });
  });

  it("rechaza usuarios sin membresía en ningún estudio", async () => {
    const org = await createOrg("Estudio Ficticio");
    const { membership } = await createMember(org.id, "sinestudio@ficticio.test", "ACCOUNTANT");
    await testDb.membership.delete({ where: { id: membership.id } });
    const { response } = await login(app, "sinestudio@ficticio.test");
    expect(response.statusCode).toBe(401);
  });

  it.each([{}, { email: "no-es-email", password: "x" }, { email: "a@b.test" }])(
    "responde 400 ante un body inválido: %j",
    async (payload) => {
      const response = await app.inject({
        method: "POST",
        url: "/auth/login",
        headers: { origin: TEST_ORIGIN },
        payload,
      });
      expect(response.statusCode).toBe(400);
      expect(response.json()).toMatchObject({ error: "INVALID_REQUEST" });
    },
  );

  it("un nuevo login revoca la sesión anterior del mismo navegador", async () => {
    await setupAccountant();
    const first = await login(app, "contadora@ficticio.test");
    const second = await app.inject({
      method: "POST",
      url: "/auth/login",
      headers: { origin: TEST_ORIGIN },
      cookies: withSession(first.token),
      payload: { email: "contadora@ficticio.test", password: "contraseña-de-prueba-ficticia" },
    });
    expect(second.statusCode).toBe(200);

    const me = await app.inject({ method: "GET", url: "/auth/me", cookies: withSession(first.token) });
    expect(me.statusCode).toBe(401);
  });
});

describe("GET /auth/me", () => {
  it("sin cookie responde 401 y no marca la sesión como terminada", async () => {
    const response = await app.inject({ method: "GET", url: "/auth/me" });
    expect(response.statusCode).toBe(401);
    expect(response.json()).toMatchObject({ error: "UNAUTHENTICATED" });
    expect(response.json().sessionEnded).toBeUndefined();
  });

  it("con un token inventado responde 401, marca la sesión como terminada y borra la cookie", async () => {
    const response = await app.inject({ method: "GET", url: "/auth/me", cookies: withSession("inventado") });
    expect(response.statusCode).toBe(401);
    expect(response.json()).toMatchObject({ error: "UNAUTHENTICATED", sessionEnded: true });
    const cleared = response.cookies.find((c) => c.name === SESSION_COOKIE);
    expect(cleared?.value).toBe("");
  });

  it("con sesión válida devuelve usuario, estudio y rol", async () => {
    const { org, user } = await setupAccountant();
    const { token } = await login(app, "contadora@ficticio.test");
    const response = await app.inject({ method: "GET", url: "/auth/me", cookies: withSession(token) });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      user: { id: user.id, email: user.email, name: user.name },
      organization: { id: org.id, name: org.name },
      role: "ACCOUNTANT",
    });
  });

  it("una sesión vencida responde 401", async () => {
    await setupAccountant();
    const { token } = await login(app, "contadora@ficticio.test");
    await testDb.session.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } });

    const response = await app.inject({ method: "GET", url: "/auth/me", cookies: withSession(token) });
    expect(response.statusCode).toBe(401);
    expect(response.json()).toMatchObject({ sessionEnded: true });
  });

  it("más de 2 h sin actividad cierra la sesión y la marca revocada", async () => {
    await setupAccountant();
    const { token } = await login(app, "contadora@ficticio.test");
    const twoHoursAndOneMinuteAgo = new Date(Date.now() - (2 * 60 + 1) * 60 * 1000);
    await testDb.session.updateMany({ data: { lastSeenAt: twoHoursAndOneMinuteAgo } });

    const response = await app.inject({ method: "GET", url: "/auth/me", cookies: withSession(token) });
    expect(response.statusCode).toBe(401);
    expect(response.json()).toMatchObject({ sessionEnded: true });
    const session = await testDb.session.findUnique({ where: { tokenHash: hashSessionToken(token!) } });
    expect(session?.revokedAt).not.toBeNull();
  });

  it("una pausa menor a 2 h mantiene la sesión y renueva la última actividad", async () => {
    await setupAccountant();
    const { token } = await login(app, "contadora@ficticio.test");
    const ninetyMinutesAgo = new Date(Date.now() - 90 * 60 * 1000);
    await testDb.session.updateMany({ data: { lastSeenAt: ninetyMinutesAgo } });

    const response = await app.inject({ method: "GET", url: "/auth/me", cookies: withSession(token) });
    expect(response.statusCode).toBe(200);
    const session = await testDb.session.findUnique({ where: { tokenHash: hashSessionToken(token!) } });
    expect(session!.lastSeenAt.getTime()).toBeGreaterThan(Date.now() - 60 * 1000);
  });

  it("la actividad no extiende el vencimiento absoluto de 8 h", async () => {
    await setupAccountant();
    const { token } = await login(app, "contadora@ficticio.test");
    await testDb.session.updateMany({ data: { expiresAt: new Date(Date.now() - 1000), lastSeenAt: new Date() } });

    const response = await app.inject({ method: "GET", url: "/auth/me", cookies: withSession(token) });
    expect(response.statusCode).toBe(401);
  });

  it("desactivar al usuario corta su sesión activa", async () => {
    const { user } = await setupAccountant();
    const { token } = await login(app, "contadora@ficticio.test");
    await testDb.user.update({ where: { id: user.id }, data: { isActive: false } });

    const response = await app.inject({ method: "GET", url: "/auth/me", cookies: withSession(token) });
    expect(response.statusCode).toBe(401);
  });

  it("quitar la membresía corta su sesión activa", async () => {
    const { membership } = await setupAccountant();
    const { token } = await login(app, "contadora@ficticio.test");
    await testDb.membership.delete({ where: { id: membership.id } });

    const response = await app.inject({ method: "GET", url: "/auth/me", cookies: withSession(token) });
    expect(response.statusCode).toBe(401);
  });
});

describe("POST /auth/logout", () => {
  it("revoca la sesión en la base y la cookie deja de servir", async () => {
    await setupAccountant();
    const { token } = await login(app, "contadora@ficticio.test");

    const logout = await app.inject({
      method: "POST",
      url: "/auth/logout",
      headers: { origin: TEST_ORIGIN },
      cookies: withSession(token),
    });
    expect(logout.statusCode).toBe(204);

    const session = await testDb.session.findUnique({ where: { tokenHash: hashSessionToken(token!) } });
    expect(session?.revokedAt).not.toBeNull();

    const me = await app.inject({ method: "GET", url: "/auth/me", cookies: withSession(token) });
    expect(me.statusCode).toBe(401);
  });

  it("sin sesión igual responde 204 (idempotente)", async () => {
    const response = await app.inject({ method: "POST", url: "/auth/logout", headers: { origin: TEST_ORIGIN } });
    expect(response.statusCode).toBe(204);
  });
});

describe("protección CSRF por origen", () => {
  it("rechaza un login con Origin de otro sitio", async () => {
    await setupAccountant();
    const response = await app.inject({
      method: "POST",
      url: "/auth/login",
      headers: { origin: "https://sitio-malicioso.example" },
      payload: { email: "contadora@ficticio.test", password: "contraseña-de-prueba-ficticia" },
    });
    expect(response.statusCode).toBe(403);
    expect(response.json()).toMatchObject({ error: "CROSS_SITE_REQUEST" });
    expect(await testDb.session.count()).toBe(0);
  });

  it("rechaza un POST marcado por el navegador como cross-site", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/auth/logout",
      headers: { "sec-fetch-site": "cross-site" },
    });
    expect(response.statusCode).toBe(403);
  });
});

describe("límite de intentos de login", () => {
  it("por defecto permite 5 intentos y bloquea el 6º", async () => {
    await app.close();
    app = await buildTestApp({ loginRateLimit: undefined });
    await setupAccountant();

    for (let i = 1; i <= 5; i++) {
      const { response } = await login(app, "contadora@ficticio.test", `mala-${i}-xxxxxxxx`);
      expect(response.statusCode).toBe(401);
    }
    const { response } = await login(app, "contadora@ficticio.test");
    expect(response.statusCode).toBe(429);
  });

  it("después de superar el máximo responde 429", async () => {
    await app.close();
    app = await buildTestApp({ loginRateLimit: { max: 2, timeWindow: 60_000 } });
    await setupAccountant();

    await login(app, "contadora@ficticio.test", "mala-1-xxxxxxxx");
    await login(app, "contadora@ficticio.test", "mala-2-xxxxxxxx");
    const { response } = await login(app, "contadora@ficticio.test");

    expect(response.statusCode).toBe(429);
    expect(response.json()).toMatchObject({ error: "RATE_LIMITED" });
  });
});
