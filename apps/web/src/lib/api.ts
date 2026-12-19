import type { ApiErrorCode, ApiErrorResponse, AuthMeResponse, LoginRequest } from "@vep/shared";

/** Todas las llamadas pasan por el proxy del mismo origen (ver astro.config.mjs). */
const API_BASE = "/api";

export type ApiClientError = ApiErrorCode | "NETWORK_ERROR" | "UNEXPECTED";

export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: ApiClientError };

async function request<T>(path: string, init: RequestInit = {}): Promise<ApiResult<T>> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...init,
      credentials: "same-origin",
      headers: init.body ? { "content-type": "application/json", ...init.headers } : init.headers,
    });
  } catch {
    return { ok: false, error: "NETWORK_ERROR" };
  }

  if (response.status === 204) return { ok: true, data: undefined as T };
  if (response.ok) return { ok: true, data: (await response.json()) as T };

  const body = (await response.json().catch(() => null)) as Partial<ApiErrorResponse> | null;
  return { ok: false, error: body?.error ?? "UNEXPECTED" };
}

export function login(credentials: LoginRequest) {
  return request<AuthMeResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify(credentials),
  });
}

export function getMe() {
  return request<AuthMeResponse>("/auth/me");
}

export function logout() {
  return request<void>("/auth/logout", { method: "POST" });
}

const LOGIN_ERROR_MESSAGES: Partial<Record<ApiClientError, string>> = {
  INVALID_CREDENTIALS: "Email o contraseña incorrectos.",
  INVALID_REQUEST: "Completá email y contraseña.",
  RATE_LIMITED: "Demasiados intentos. Esperá 15 minutos y volvé a probar.",
  NETWORK_ERROR: "No pudimos conectar con el servidor. Revisá que la API esté levantada.",
};

export function loginErrorMessage(error: ApiClientError): string {
  return LOGIN_ERROR_MESSAGES[error] ?? "Ocurrió un error inesperado. Probá de nuevo.";
}
