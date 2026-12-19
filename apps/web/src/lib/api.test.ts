import { afterEach, describe, expect, it, vi } from "vitest";
import { getMe, login, loginErrorMessage, logout } from "./api";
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
});

describe("mensajes para la persona usuaria", () => {
  it.each([
    ["INVALID_CREDENTIALS", "Email o contraseña incorrectos."],
    ["RATE_LIMITED", "Demasiados intentos. Esperá 15 minutos y volvé a probar."],
    ["NETWORK_ERROR", "No pudimos conectar con el servidor. Revisá que la API esté levantada."],
  ] as const)("%s → mensaje claro", (code, message) => {
    expect(loginErrorMessage(code)).toBe(message);
  });

  it("códigos no previstos caen en un mensaje genérico", () => {
    expect(loginErrorMessage("UNEXPECTED")).toBe("Ocurrió un error inesperado. Probá de nuevo.");
  });

  it("etiquetas de rol en castellano", () => {
    expect(roleLabel("ORG_ADMIN")).toBe("Administración del estudio");
    expect(roleLabel("ACCOUNTANT")).toBe("Contador/a");
  });
});
