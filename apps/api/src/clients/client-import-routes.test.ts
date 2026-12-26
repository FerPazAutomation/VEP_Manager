import ExcelJS from "exceljs";
import { afterAll, afterEach, beforeEach, describe, expect, it } from "vitest";
import { IMPORT_FILE_MESSAGES, IMPORT_ROW_MESSAGES } from "@vep/business-rules";
import type { ClientImportResponse, ClientListResponse } from "@vep/shared";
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
const FAKE_CLAVE = "NO-DEBE-GUARDARSE";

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

async function xlsxBuffer(rows: (string | number)[][]): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Clientes");
  for (const row of rows) sheet.addRow(row);
  return Buffer.from(await workbook.xlsx.writeBuffer());
}

function multipartFile(buffer: Buffer, filename: string) {
  const boundary = "----VEPImportBoundary";
  const head = Buffer.from(
    `--${boundary}\r\n` +
      `Content-Disposition: form-data; name="file"; filename="${filename}"\r\n` +
      `Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet\r\n\r\n`,
  );
  const tail = Buffer.from(`\r\n--${boundary}--\r\n`);
  return {
    payload: Buffer.concat([head, buffer, tail]),
    headers: { "content-type": `multipart/form-data; boundary=${boundary}`, origin: TEST_ORIGIN },
  };
}

async function importFile(cookies: Record<string, string>, buffer: Buffer, filename = "clientes.xlsx") {
  const form = multipartFile(buffer, filename);
  return app.inject({
    method: "POST",
    url: "/clients/import",
    cookies,
    payload: form.payload,
    headers: form.headers,
  });
}

describe("POST /clients/import", () => {
  it("sin sesión responde 401", async () => {
    const buffer = await xlsxBuffer([["CLIENTE", "CUIT", "MEDIO DE PAGO", "TELEFONO"]]);
    const form = multipartFile(buffer, "clientes.xlsx");
    const response = await app.inject({
      method: "POST",
      url: "/clients/import",
      payload: form.payload,
      headers: form.headers,
    });
    expect(response.statusCode).toBe(401);
  });

  it.each(["admin@demo.test", "contadora@demo.test"])("%s importa clientes ficticios del estudio", async (email) => {
    const cookies = await sessionOf(email);
    const buffer = await xlsxBuffer([
      ["CLIENTE", "CUIT", "CLAVE", "MEDIO DE PAGO", "TELEFONO", "EMAIL"],
      ["Almacén Ficticio", CUIT_A, FAKE_CLAVE, "QR", "11 1234-5678", "Almacen@Ficticio.TEST"],
      ["Estudio Ficticio", CUIT_B, FAKE_CLAVE, "LINK", "", ""],
    ]);

    const response = await importFile(cookies, buffer);
    expect(response.statusCode).toBe(200);
    expect(response.json<ClientImportResponse>()).toEqual({
      created: 2,
      updated: 0,
      imported: 2,
      rejected: 0,
      rejections: [],
    });
    expect(response.body).not.toContain(FAKE_CLAVE);
    expect(response.body).not.toContain(CUIT_A);

    const stored = await testDb.client.findMany({ where: { organizationId: demoId }, orderBy: { name: "asc" } });
    expect(stored).toHaveLength(2);
    expect(stored[0]).toMatchObject({
      name: "Almacén Ficticio",
      cuit: CUIT_A,
      phone: "+5491112345678",
      email: "almacen@ficticio.test",
      preferredPaymentMethod: "QR",
      isActive: true,
    });
    expect(stored[1]).toMatchObject({
      name: "Estudio Ficticio",
      preferredPaymentMethod: "PAGAR",
      phone: null,
      email: null,
    });
    expect(JSON.stringify(stored)).not.toContain(FAKE_CLAVE);

    const list = await app.inject({ method: "GET", url: "/clients", cookies });
    expect(list.json<ClientListResponse>().clients.map((c) => c.cuitMasked)).toEqual([
      "20-1******8-6",
      "27-0******1-4",
    ]);
  });

  it("si el CUIT ya existe, actualiza nombre y medio, conserva celular vacío y no reactiva", async () => {
    await testDb.client.create({
      data: {
        organizationId: demoId,
        name: "Nombre Viejo",
        cuit: CUIT_A,
        phone: "+5491112345678",
        email: "viejo@ficticio.test",
        preferredPaymentMethod: "QR",
        isActive: false,
      },
    });
    const cookies = await sessionOf("contadora@demo.test");
    const buffer = await xlsxBuffer([
      ["CLIENTE", "CUIT", "MEDIO DE PAGO", "TELEFONO"],
      ["Nombre Nuevo", CUIT_A, "BANELCO", ""],
    ]);

    const response = await importFile(cookies, buffer);
    expect(response.json<ClientImportResponse>()).toMatchObject({ created: 0, updated: 1, imported: 1, rejected: 0 });

    const stored = await testDb.client.findFirstOrThrow({ where: { organizationId: demoId, cuit: CUIT_A } });
    expect(stored).toMatchObject({
      name: "Nombre Nuevo",
      phone: "+5491112345678",
      email: "viejo@ficticio.test",
      preferredPaymentMethod: "PAGOMISCUENTAS",
      isActive: false,
    });
  });

  it("rechaza un email inválido e importa el resto", async () => {
    const cookies = await sessionOf("contadora@demo.test");
    const buffer = await xlsxBuffer([
      ["CLIENTE", "CUIT", "MEDIO DE PAGO", "TELEFONO", "EMAIL"],
      ["Bueno", CUIT_A, "QR", "", "bueno@ficticio.test"],
      ["Email malo", CUIT_B, "QR", "", "sin-arroba"],
    ]);

    const body = (await importFile(cookies, buffer)).json<ClientImportResponse>();
    expect(body.created).toBe(1);
    expect(body.rejected).toBe(1);
    expect(body.rejections[0]?.row).toBe(3);
    expect(await testDb.client.findFirstOrThrow({ where: { cuit: CUIT_A } })).toMatchObject({
      email: "bueno@ficticio.test",
    });
  });

  it("rechaza CUIT inválido y medio inválido, e importa el resto", async () => {
    const cookies = await sessionOf("contadora@demo.test");
    const buffer = await xlsxBuffer([
      ["CLIENTE", "CUIT", "MEDIO DE PAGO", "TELEFONO"],
      ["Bueno", CUIT_A, "QR", ""],
      ["CUIT malo", "20123456787", "QR", ""],
      ["Medio malo", CUIT_B, "EFECTIVO", ""],
      ["También bueno", CUIT_C, "LINK", ""],
    ]);

    const body = (await importFile(cookies, buffer)).json<ClientImportResponse>();
    expect(body.created).toBe(2);
    expect(body.rejected).toBe(2);
    expect(body.rejections.map((r) => r.row)).toEqual([3, 4]);
    expect(await testDb.client.count({ where: { organizationId: demoId } })).toBe(2);
  });

  it("si el CUIT se repite en el archivo, entra la primera fila válida", async () => {
    const cookies = await sessionOf("contadora@demo.test");
    const buffer = await xlsxBuffer([
      ["CLIENTE", "CUIT", "MEDIO DE PAGO", "TELEFONO"],
      ["Inválida", CUIT_A, "EFECTIVO", ""],
      ["Primera válida", CUIT_A, "QR", ""],
      ["Repetida", CUIT_A, "LINK", ""],
    ]);

    const body = (await importFile(cookies, buffer)).json<ClientImportResponse>();
    expect(body).toMatchObject({ created: 1, rejected: 2 });
    expect(body.rejections[1]).toEqual({ row: 4, reason: IMPORT_ROW_MESSAGES.duplicateInFile });
    expect((await testDb.client.findFirstOrThrow({ where: { cuit: CUIT_A } })).name).toBe("Primera válida");
  });

  it("rechaza una fila vacía e importa las demás", async () => {
    const cookies = await sessionOf("contadora@demo.test");
    const buffer = await xlsxBuffer([
      ["CLIENTE", "CUIT", "MEDIO DE PAGO", "TELEFONO"],
      ["Bueno", CUIT_A, "QR", ""],
      ["", "", "", ""],
      ["Otro", CUIT_B, "LINK", ""],
    ]);

    const body = (await importFile(cookies, buffer)).json<ClientImportResponse>();
    expect(body.created).toBe(2);
    expect(body.rejections).toEqual([{ row: 3, reason: IMPORT_ROW_MESSAGES.empty }]);
  });

  it("el mismo CUIT puede existir en otro estudio y no se toca", async () => {
    await testDb.client.create({
      data: {
        organizationId: norteId,
        name: "Del Norte",
        cuit: CUIT_A,
        preferredPaymentMethod: "QR",
      },
    });
    const cookies = await sessionOf("contadora@demo.test");
    const buffer = await xlsxBuffer([
      ["CLIENTE", "CUIT", "MEDIO DE PAGO", "TELEFONO"],
      ["Del Demo", CUIT_A, "LINK", ""],
    ]);

    expect((await importFile(cookies, buffer)).json<ClientImportResponse>().created).toBe(1);
    expect(await testDb.client.findFirstOrThrow({ where: { organizationId: norteId, cuit: CUIT_A } })).toMatchObject({
      name: "Del Norte",
      preferredPaymentMethod: "QR",
    });
    expect(await testDb.client.count({ where: { organizationId: demoId } })).toBe(1);
  });

  it("un estudio no importa sobre otro aunque mande organizationId", async () => {
    const cookies = await sessionOf("contadora@norte.test");
    const buffer = await xlsxBuffer([
      ["CLIENTE", "CUIT", "MEDIO DE PAGO", "TELEFONO"],
      ["Norte", CUIT_B, "QR", ""],
    ]);
    const form = multipartFile(buffer, "clientes.xlsx");
    const response = await app.inject({
      method: "POST",
      url: `/clients/import?organizationId=${demoId}`,
      cookies,
      payload: form.payload,
      headers: form.headers,
    });
    expect(response.statusCode).toBe(200);
    expect(await testDb.client.count({ where: { organizationId: demoId } })).toBe(0);
    expect(await testDb.client.count({ where: { organizationId: norteId } })).toBe(1);
  });

  it.each([
    ["csv", "clientes.csv", Buffer.from("CLIENTE,CUIT\n")],
    ["encabezados distintos", "clientes.xlsx", null],
  ] as const)("archivo inválido (%s) no importa nada", async (kind, filename, raw) => {
    const cookies = await sessionOf("contadora@demo.test");
    const buffer =
      raw ??
      (await xlsxBuffer([
        ["nombre", "apellido", "cuit", "clave"],
        ["X", "Y", CUIT_A, FAKE_CLAVE],
      ]));
    const response = await importFile(cookies, buffer, filename);
    expect(response.statusCode).toBe(400);
    expect(response.json()).toMatchObject({ error: "INVALID_IMPORT_FILE" });
    expect(response.body).not.toContain(FAKE_CLAVE);
    expect(await testDb.client.count()).toBe(0);
    if (kind === "csv") expect(response.json().message).toBe(IMPORT_FILE_MESSAGES.notXlsx);
  });

  it("solo encabezados: importa cero y no falla", async () => {
    const cookies = await sessionOf("contadora@demo.test");
    const buffer = await xlsxBuffer([["CLIENTE", "CUIT", "CLAVE", "MEDIO DE PAGO", "TELEFONO"]]);
    const response = await importFile(cookies, buffer);
    expect(response.statusCode).toBe(200);
    expect(response.json<ClientImportResponse>()).toEqual({
      created: 0,
      updated: 0,
      imported: 0,
      rejected: 0,
      rejections: [],
    });
  });

  it("rechaza requests desde otro origen (CSRF)", async () => {
    const cookies = await sessionOf("contadora@demo.test");
    const buffer = await xlsxBuffer([
      ["CLIENTE", "CUIT", "MEDIO DE PAGO", "TELEFONO"],
      ["X", CUIT_A, "QR", ""],
    ]);
    const form = multipartFile(buffer, "clientes.xlsx");
    const response = await app.inject({
      method: "POST",
      url: "/clients/import",
      cookies,
      payload: form.payload,
      headers: { ...form.headers, origin: "https://sitio-malicioso.test" },
    });
    expect(response.statusCode).toBe(403);
    expect(await testDb.client.count()).toBe(0);
  });
});
