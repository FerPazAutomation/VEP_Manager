import { afterEach, describe, expect, it, vi } from "vitest";
import {
  apiErrorMessage,
  createClient,
  getClient,
  confirmSimulatedBatch,
  markBatchItemSent,
  getSimulatedBatch,
  listAuditEvents,
  importClients,
  getMe,
  listClients,
  login,
  loginErrorMessage,
  loginRedirectPath,
  logout,
  updateClient,
} from "./api";
import { roleLabel } from "./roles";

const ME = {
  user: { id: "u1", email: "contadora@ficticio.test", name: "Contadora Ficticia" },
  organization: { id: "o1", name: "Estudio Ficticio" },
  role: "ACCOUNTANT" as const,
};

function stubFetch(impl: (url: string, init?: RequestInit) => Promise<Response>) {
  const fn = vi.fn(impl);
  vi.stubGlobal("fetch", fn);
  return fn;
}

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("cliente de API", () => {
  it("login pega al proxy /api con credenciales del mismo origen y JSON", async () => {
    const fetchMock = stubFetch(async () => json(200, ME));
    const result = await login({ email: "contadora@ficticio.test", password: "ficticia" });

    expect(result).toEqual({ ok: true, data: ME });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/auth/login");
    expect(init).toMatchObject({
      method: "POST",
      credentials: "same-origin",
      headers: { "content-type": "application/json" },
    });
  });

  it("traduce el código de error de la API", async () => {
    stubFetch(async () => json(401, { error: "INVALID_CREDENTIALS", message: "x" }));
    expect(await login({ email: "a@b.test", password: "x" })).toEqual({
      ok: false,
      error: "INVALID_CREDENTIALS",
    });
  });

  it("si la sesión ya no sirve, el login muestra el aviso", async () => {
    stubFetch(async () => json(401, { error: "UNAUTHENTICATED", message: "x", sessionEnded: true }));
    expect(await getMe()).toEqual({ ok: false, error: "UNAUTHENTICATED", sessionEnded: true });
    expect(loginRedirectPath(true)).toBe("/login?motivo=sesion");
    expect(loginRedirectPath(false)).toBe("/login");
    expect(loginRedirectPath()).toBe("/login");
  });

  it("si la API no responde devuelve NETWORK_ERROR (no lanza)", async () => {
    stubFetch(async () => {
      throw new TypeError("fetch failed");
    });
    expect(await getMe()).toEqual({ ok: false, error: "NETWORK_ERROR" });
  });

  it("un error sin cuerpo JSON se informa como UNEXPECTED", async () => {
    stubFetch(async () => new Response("Bad Gateway", { status: 502 }));
    expect(await getMe()).toEqual({ ok: false, error: "UNEXPECTED" });
  });

  it("logout acepta 204 sin cuerpo", async () => {
    stubFetch(async () => new Response(null, { status: 204 }));
    expect(await logout()).toEqual({ ok: true, data: undefined });
  });

  it("listClients pide el filtro de estado", async () => {
    const fetchMock = stubFetch(async () => json(200, { clients: [] }));
    await listClients("inactive");
    expect(fetchMock.mock.calls[0][0]).toBe("/api/clients?status=inactive");
  });

  it("getSimulatedBatch pide el lote del estudio de la sesión", async () => {
    const fetchMock = stubFetch(async () => json(200, { simulated: true, items: [] }));
    await getSimulatedBatch();
    expect(fetchMock.mock.calls[0][0]).toBe("/api/batches/simulated");
  });

  it("confirmSimulatedBatch envía POST al lote de la sesión", async () => {
    const fetchMock = stubFetch(async () => json(200, { simulated: true, items: [], confirmation: null }));
    await confirmSimulatedBatch();
    expect(fetchMock.mock.calls[0][0]).toBe("/api/batches/simulated/confirm");
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: "POST" });
  });

  it("markBatchItemSent usa POST y escapa el id", async () => {
    const fetchMock = stubFetch(async () => json(200, { simulated: true, items: [] }));
    await markBatchItemSent("a/b");
    expect(fetchMock.mock.calls[0][0]).toBe("/api/batches/simulated/items/a%2Fb/sent");
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: "POST" });
  });

  it("listAuditEvents pide la actividad del estudio de la sesión", async () => {
    const fetchMock = stubFetch(async () => json(200, { events: [] }));
    await listAuditEvents();
    expect(fetchMock.mock.calls[0][0]).toBe("/api/audit");
  });

  it("updateClient usa PATCH y escapa el id", async () => {
    const fetchMock = stubFetch(async () => json(200, {}));
    await updateClient("a/b", { isActive: false });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/clients/a%2Fb");
    expect(init).toMatchObject({ method: "PATCH", body: JSON.stringify({ isActive: false }) });
  });

  it("getClient escapa el id y traduce un 404", async () => {
    const fetchMock = stubFetch(async () => json(404, { error: "NOT_FOUND", message: "x" }));
    const result = await getClient("a/b");
    expect(fetchMock.mock.calls[0][0]).toBe("/api/clients/a%2Fb");
    expect(result).toEqual({ ok: false, error: "NOT_FOUND" });
  });

  it("importClients envía FormData sin forzar JSON", async () => {
    const fetchMock = stubFetch(async () => json(200, { created: 1, updated: 0, imported: 1, rejected: 0, rejections: [] }));
    const file = new File(["xlsx"], "clientes.xlsx");
    await importClients(file);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/clients/import");
    expect(init?.method).toBe("POST");
    expect(init?.body).toBeInstanceOf(FormData);
    expect(init?.headers).toBeUndefined();
  });

  it("devuelve el mensaje de un archivo de importación inválido", async () => {
    stubFetch(async () => json(400, { error: "INVALID_IMPORT_FILE", message: "Los encabezados no coinciden." }));
    const result = await importClients(new File(["x"], "clientes.xlsx"));
    expect(result).toEqual({
      ok: false,
      error: "INVALID_IMPORT_FILE",
      message: "Los encabezados no coinciden.",
    });
  });

  it("devuelve los errores por campo de la API", async () => {
    stubFetch(async () =>
      json(409, { error: "CLIENT_CUIT_TAKEN", message: "x", fieldErrors: { cuit: "Ya hay un cliente con ese CUIT en el estudio." } }),
    );
    expect(await createClient({ name: "X", cuit: "20123456786", preferredPaymentMethod: "QR" })).toEqual({
      ok: false,
      error: "CLIENT_CUIT_TAKEN",
      fieldErrors: { cuit: "Ya hay un cliente con ese CUIT en el estudio." },
    });
  });
});

describe("mensajes para la persona usuaria", () => {
  it.each([
    ["INVALID_CREDENTIALS", "Email o contraseña incorrectos."],
    ["RATE_LIMITED", "Demasiados intentos. Esperá 15 minutos y volvé a probar."],
    ["NETWORK_ERROR", "No pudimos conectar. Probá de nuevo en un momento."],
  ] as const)("%s → mensaje claro", (code, message) => {
    expect(loginErrorMessage(code)).toBe(message);
  });

  it("códigos no previstos caen en un mensaje genérico", () => {
    expect(loginErrorMessage("UNEXPECTED")).toBe("Ocurrió un error inesperado. Probá de nuevo.");
  });

  it.each([
    ["NOT_FOUND", "No encontramos ese cliente. Puede que no exista o que sea de otro estudio."],
    ["CLIENT_CUIT_TAKEN", "Ya hay un cliente con ese CUIT en el estudio."],
  ] as const)("%s → mensaje de clientes", (code, message) => {
    expect(apiErrorMessage(code)).toBe(message);
  });

  it("etiquetas de rol en castellano", () => {
    expect(roleLabel("ORG_ADMIN")).toBe("Administración del estudio");
    expect(roleLabel("ACCOUNTANT")).toBe("Contador/a");
  });
});
