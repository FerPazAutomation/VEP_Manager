import { afterAll, afterEach, beforeEach, describe, expect, it } from "vitest";
import type { ClientDetail, ClientListResponse, CreateClientRequest } from "@vep/shared";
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

// CUITs ficticios con dígito verificador válido.
const CUIT_A = "20123456786";
const CUIT_B = "27000000014";
const CUIT_C = "30712345671";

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

function validClient(overrides: Partial<CreateClientRequest> = {}): CreateClientRequest {
  return { name: "Cliente Ficticio SRL", cuit: CUIT_A, preferredPaymentMethod: "QR", ...overrides };
}

async function createClient(cookies: Record<string, string>, payload: object) {
  return app.inject({ method: "POST", url: "/clients", headers: { origin: TEST_ORIGIN }, cookies, payload });
}

async function patchClient(cookies: Record<string, string>, id: string, payload: object) {
  return app.inject({ method: "PATCH", url: `/clients/${id}`, headers: { origin: TEST_ORIGIN }, cookies, payload });
}

async function seedClient(organizationId: string, data: { name: string; cuit: string; isActive?: boolean }) {
  return testDb.client.create({ data: { organizationId, preferredPaymentMethod: "PAGAR", ...data } });
}

describe("sin sesión", () => {
  it.each([
    ["GET", "/clients"],
    ["GET", "/clients/cualquiera"],
    ["POST", "/clients"],
    ["PATCH", "/clients/cualquiera"],
  ] as const)("%s %s responde 401", async (method, url) => {
    const response = await app.inject({ method, url, headers: { origin: TEST_ORIGIN }, payload: {} });
    expect(response.statusCode).toBe(401);
  });
});

describe("POST /clients", () => {
  it.each(["admin@demo.test", "contadora@demo.test"])("%s puede dar de alta y se normalizan los datos", async (email) => {
    const cookies = await sessionOf(email);
    const response = await createClient(
      cookies,
      validClient({
        name: "  Cliente Ficticio SRL  ",
        cuit: "20-12345678-6",
        phone: "011 15 1234-5678",
        email: "  Cliente@Ficticio.TEST ",
      }),
    );

    expect(response.statusCode).toBe(201);
    const body = response.json<ClientDetail>();
    expect(body).toMatchObject({
      name: "Cliente Ficticio SRL",
      cuit: CUIT_A,
      phone: "+5491112345678",
      email: "cliente@ficticio.test",
      preferredPaymentMethod: "QR",
      isActive: true,
    });
    const stored = await testDb.client.findUniqueOrThrow({ where: { id: body.id } });
    expect(stored.organizationId).toBe(demoId);
  });

  it("ignora un organizationId enviado por el navegador", async () => {
    const cookies = await sessionOf("contadora@demo.test");
    const response = await createClient(cookies, { ...validClient(), organizationId: norteId });

    expect(response.statusCode).toBe(201);
    const stored = await testDb.client.findUniqueOrThrow({ where: { id: response.json<ClientDetail>().id } });
    expect(stored.organizationId).toBe(demoId);
  });

  it.each([
    ["nombre vacío", { name: "   " }, "name"],
    ["CUIT con letras", { cuit: "20-1234567A-6" }, "cuit"],
    ["CUIT corto", { cuit: "2012345678" }, "cuit"],
    ["CUIT con dígito verificador incorrecto", { cuit: "20123456787" }, "cuit"],
    ["celular sin código de área", { phone: "1234-5678" }, "phone"],
    ["email inválido", { email: "sin-arroba" }, "email"],
    ["medio de pago inexistente", { preferredPaymentMethod: "EFECTIVO" }, "preferredPaymentMethod"],
  ])("rechaza %s con error en el campo", async (_case, override, field) => {
    const cookies = await sessionOf("contadora@demo.test");
    const response = await createClient(cookies, { ...validClient(), ...override });

    expect(response.statusCode).toBe(400);
    const body = response.json();
    expect(body.error).toBe("INVALID_REQUEST");
    expect(Object.keys(body.fieldErrors)).toEqual([field]);
    expect(await testDb.client.count()).toBe(0);
  });

  it("exige nombre, CUIT y medio de pago", async () => {
    const cookies = await sessionOf("contadora@demo.test");
    const response = await createClient(cookies, {});
    expect(response.statusCode).toBe(400);
    expect(Object.keys(response.json().fieldErrors).sort()).toEqual(["cuit", "name", "preferredPaymentMethod"]);
  });

  it("celular vacío se guarda como sin celular", async () => {
    const cookies = await sessionOf("contadora@demo.test");
    const response = await createClient(cookies, validClient({ phone: "  " }));
    expect(response.statusCode).toBe(201);
    expect(response.json<ClientDetail>().phone).toBeNull();
  });

  it("email vacío se guarda como sin email", async () => {
    const cookies = await sessionOf("contadora@demo.test");
    const response = await createClient(cookies, validClient({ email: "  " }));
    expect(response.statusCode).toBe(201);
    expect(response.json<ClientDetail>().email).toBeNull();
  });

  it("responde 409 si el CUIT ya existe en el mismo estudio", async () => {
    await seedClient(demoId, { name: "Existente", cuit: CUIT_A });
    const cookies = await sessionOf("contadora@demo.test");
    const response = await createClient(cookies, validClient({ cuit: "20-12345678-6" }));

    expect(response.statusCode).toBe(409);
    expect(response.json()).toMatchObject({ error: "CLIENT_CUIT_TAKEN", fieldErrors: { cuit: expect.any(String) } });
  });

  it("el mismo CUIT puede existir en otro estudio", async () => {
    await seedClient(norteId, { name: "Del Norte", cuit: CUIT_A });
    const cookies = await sessionOf("contadora@demo.test");
    const response = await createClient(cookies, validClient());
    expect(response.statusCode).toBe(201);
  });

  it("rechaza requests desde otro origen (CSRF)", async () => {
    const cookies = await sessionOf("contadora@demo.test");
    const response = await app.inject({
      method: "POST",
      url: "/clients",
      headers: { origin: "https://sitio-malicioso.test" },
      cookies,
      payload: validClient(),
    });
    expect(response.statusCode).toBe(403);
    expect(await testDb.client.count()).toBe(0);
  });
});

describe("GET /clients", () => {
  beforeEach(async () => {
    await seedClient(demoId, { name: "Beta Activo", cuit: CUIT_A });
    await seedClient(demoId, { name: "Alfa Activo", cuit: CUIT_B });
    await seedClient(demoId, { name: "Gamma Inactivo", cuit: CUIT_C, isActive: false });
    await seedClient(norteId, { name: "Cliente del Norte", cuit: CUIT_A });
  });

  it.each([
    [undefined, ["Alfa Activo", "Beta Activo"]],
    ["active", ["Alfa Activo", "Beta Activo"]],
    ["inactive", ["Gamma Inactivo"]],
    ["all", ["Alfa Activo", "Beta Activo", "Gamma Inactivo"]],
  ])("status=%s lista solo clientes del estudio, ordenados por nombre", async (status, expected) => {
    const cookies = await sessionOf("contadora@demo.test");
    const url = status ? `/clients?status=${status}` : "/clients";
    const response = await app.inject({ method: "GET", url, cookies });

    expect(response.statusCode).toBe(200);
    expect(response.json<ClientListResponse>().clients.map((c) => c.name)).toEqual(expected);
  });

  it("el listado muestra el CUIT enmascarado y nunca el completo", async () => {
    const cookies = await sessionOf("contadora@demo.test");
    const response = await app.inject({ method: "GET", url: "/clients", cookies });

    expect(response.body).not.toContain(CUIT_A);
    expect(response.body).not.toContain(CUIT_B);
    const beta = response.json<ClientListResponse>().clients.find((c) => c.name === "Beta Activo");
    expect(beta?.cuitMasked).toBe("20-1******8-6");
  });

  it("ignora un organizationId en la query", async () => {
    const cookies = await sessionOf("contadora@demo.test");
    const response = await app.inject({ method: "GET", url: `/clients?status=all&organizationId=${norteId}`, cookies });
    expect(response.json<ClientListResponse>().clients.map((c) => c.name)).not.toContain("Cliente del Norte");
  });

  it("status inválido responde 400", async () => {
    const cookies = await sessionOf("contadora@demo.test");
    const response = await app.inject({ method: "GET", url: "/clients?status=borrados", cookies });
    expect(response.statusCode).toBe(400);
  });
});

describe("GET /clients/:id y PATCH /clients/:id", () => {
  let demoClientId: string;
  let norteClientId: string;

  beforeEach(async () => {
    demoClientId = (await seedClient(demoId, { name: "Cliente Demo", cuit: CUIT_A })).id;
    norteClientId = (await seedClient(norteId, { name: "Cliente Norte", cuit: CUIT_B })).id;
  });

  it("el detalle devuelve el CUIT completo para editar", async () => {
    const cookies = await sessionOf("contadora@demo.test");
    const response = await app.inject({ method: "GET", url: `/clients/${demoClientId}`, cookies });
    expect(response.statusCode).toBe(200);
    expect(response.json<ClientDetail>().cuit).toBe(CUIT_A);
  });

  it("un cliente de otro estudio responde 404 (no 403) en GET y PATCH", async () => {
    const cookies = await sessionOf("contadora@demo.test");
    const get = await app.inject({ method: "GET", url: `/clients/${norteClientId}`, cookies });
    const patch = await patchClient(cookies, norteClientId, { name: "Hackeado" });

    expect(get.statusCode).toBe(404);
    expect(patch.statusCode).toBe(404);
    expect((await testDb.client.findUniqueOrThrow({ where: { id: norteClientId } })).name).toBe("Cliente Norte");
  });

  it("un id inexistente responde 404", async () => {
    const cookies = await sessionOf("contadora@demo.test");
    const response = await app.inject({ method: "GET", url: "/clients/no-existe", cookies });
    expect(response.statusCode).toBe(404);
  });

  it("edita solo los campos enviados", async () => {
    const cookies = await sessionOf("admin@demo.test");
    const response = await patchClient(cookies, demoClientId, { preferredPaymentMethod: "PAGOMISCUENTAS" });

    expect(response.statusCode).toBe(200);
    expect(response.json<ClientDetail>()).toMatchObject({
      name: "Cliente Demo",
      cuit: CUIT_A,
      preferredPaymentMethod: "PAGOMISCUENTAS",
    });
  });

  it("desactiva y reactiva (sin borrado físico)", async () => {
    const cookies = await sessionOf("contadora@demo.test");
    const off = await patchClient(cookies, demoClientId, { isActive: false });
    expect(off.json<ClientDetail>().isActive).toBe(false);

    const on = await patchClient(cookies, demoClientId, { isActive: true });
    expect(on.json<ClientDetail>().isActive).toBe(true);
    expect(await testDb.client.count({ where: { organizationId: demoId } })).toBe(1);
  });

  it("permite quitar el celular enviando vacío", async () => {
    await testDb.client.update({ where: { id: demoClientId }, data: { phone: "+5491112345678" } });
    const cookies = await sessionOf("contadora@demo.test");
    const response = await patchClient(cookies, demoClientId, { phone: "" });
    expect(response.json<ClientDetail>().phone).toBeNull();
  });

  it("permite quitar el email enviando vacío", async () => {
    await testDb.client.update({ where: { id: demoClientId }, data: { email: "cliente@ficticio.test" } });
    const cookies = await sessionOf("contadora@demo.test");
    const response = await patchClient(cookies, demoClientId, { email: "" });
    expect(response.json<ClientDetail>().email).toBeNull();
  });

  it("responde 409 si cambia a un CUIT que ya tiene otro cliente del estudio", async () => {
    await seedClient(demoId, { name: "Otro Demo", cuit: CUIT_C });
    const cookies = await sessionOf("contadora@demo.test");
    const response = await patchClient(cookies, demoClientId, { cuit: CUIT_C });
    expect(response.statusCode).toBe(409);
  });

  it.each([
    ["nombre vacío", { name: "   " }, "name"],
    ["CUIT con dígito verificador incorrecto", { cuit: "20123456787" }, "cuit"],
    ["celular sin código de área", { phone: "1234-5678" }, "phone"],
    ["email inválido", { email: "sin-arroba" }, "email"],
    ["medio de pago inexistente", { preferredPaymentMethod: "EFECTIVO" }, "preferredPaymentMethod"],
  ])("PATCH rechaza %s y no modifica el cliente", async (_case, payload, field) => {
    const cookies = await sessionOf("contadora@demo.test");
    const before = await testDb.client.findUniqueOrThrow({ where: { id: demoClientId } });
    const response = await patchClient(cookies, demoClientId, payload);

    expect(response.statusCode).toBe(400);
    expect(response.json().error).toBe("INVALID_REQUEST");
    expect(Object.keys(response.json().fieldErrors)).toEqual([field]);
    expect(await testDb.client.findUniqueOrThrow({ where: { id: demoClientId } })).toMatchObject({
      name: before.name,
      cuit: before.cuit,
      phone: before.phone,
      preferredPaymentMethod: before.preferredPaymentMethod,
    });
  });

  it("rechaza un PATCH desde otro origen (CSRF)", async () => {
    const cookies = await sessionOf("contadora@demo.test");
    const response = await app.inject({
      method: "PATCH",
      url: `/clients/${demoClientId}`,
      headers: { origin: "https://sitio-malicioso.test" },
      cookies,
      payload: { name: "No debería guardarse" },
    });
    expect(response.statusCode).toBe(403);
    expect((await testDb.client.findUniqueOrThrow({ where: { id: demoClientId } })).name).toBe("Cliente Demo");
  });

  it("no permite mover un cliente a otro estudio", async () => {
    const cookies = await sessionOf("contadora@demo.test");
    const response = await patchClient(cookies, demoClientId, { organizationId: norteId, name: "Sigue en Demo" });

    expect(response.statusCode).toBe(200);
    const stored = await testDb.client.findUniqueOrThrow({ where: { id: demoClientId } });
    expect(stored).toMatchObject({ organizationId: demoId, name: "Sigue en Demo" });
  });
});
