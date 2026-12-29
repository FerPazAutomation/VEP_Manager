import type {
  ApiErrorCode,
  ApiErrorResponse,
  AcceptInvitationRequest,
  AuditListResponse,
  AuthMeResponse,
  ClientDetail,
  ClientImportResponse,
  ClientListResponse,
  ClientStatusFilter,
  CreateClientRequest,
  CreateInvitationRequest,
  CreateInvitationResponse,
  InvitationPreviewResponse,
  LoginRequest,
  OrganizationInvitationsResponse,
  OrganizationMembersResponse,
  SimulatedBatchResponse,
  UpdateClientRequest,
} from "@vep/shared";

/** Todas las llamadas pasan por el proxy del mismo origen (ver astro.config.mjs). */
const API_BASE = "/api";

export type ApiClientError = ApiErrorCode | "NETWORK_ERROR" | "UNEXPECTED";

export type FieldErrors = Partial<Record<string, string>>;

export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: ApiClientError; fieldErrors?: FieldErrors; sessionEnded?: boolean; message?: string };

async function request<T>(path: string, init: RequestInit = {}): Promise<ApiResult<T>> {
  let response: Response;
  try {
    const jsonBody = typeof init.body === "string";
    response = await fetch(`${API_BASE}${path}`, {
      ...init,
      credentials: "same-origin",
      headers: jsonBody ? { "content-type": "application/json", ...init.headers } : init.headers,
    });
  } catch {
    return { ok: false, error: "NETWORK_ERROR" };
  }

  if (response.status === 204) return { ok: true, data: undefined as T };
  if (response.ok) return { ok: true, data: (await response.json()) as T };

  const body = (await response.json().catch(() => null)) as Partial<ApiErrorResponse> | null;
  return {
    ok: false,
    error: body?.error ?? "UNEXPECTED",
    ...(body?.fieldErrors ? { fieldErrors: body.fieldErrors } : {}),
    ...(body?.sessionEnded ? { sessionEnded: true } : {}),
    ...((body?.error === "INVALID_IMPORT_FILE" || body?.error === "INVALID_REQUEST") && body.message
      ? { message: body.message }
      : {}),
  };
}

/** Login sin aviso en la primera visita; con aviso si la sesión ya existía y dejó de servir. */
export function loginRedirectPath(sessionEnded?: boolean): string {
  return sessionEnded ? "/login?motivo=sesion" : "/login";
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

export function listClients(status: ClientStatusFilter) {
  return request<ClientListResponse>(`/clients?status=${status}`);
}

export function getClient(id: string) {
  return request<ClientDetail>(`/clients/${encodeURIComponent(id)}`);
}

export function createClient(client: CreateClientRequest) {
  return request<ClientDetail>("/clients", { method: "POST", body: JSON.stringify(client) });
}

export function updateClient(id: string, changes: UpdateClientRequest) {
  return request<ClientDetail>(`/clients/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(changes),
  });
}

export function importClients(file: File) {
  const body = new FormData();
  body.append("file", file);
  return request<ClientImportResponse>("/clients/import", { method: "POST", body });
}

export function getSimulatedBatch() {
  return request<SimulatedBatchResponse>("/batches/simulated");
}

export function confirmSimulatedBatch() {
  return request<SimulatedBatchResponse>("/batches/simulated/confirm", { method: "POST" });
}

export function markBatchItemSent(clientId: string) {
  return request<SimulatedBatchResponse>(`/batches/simulated/items/${encodeURIComponent(clientId)}/sent`, {
    method: "POST",
  });
}

export function listAuditEvents() {
  return request<AuditListResponse>("/audit");
}

export function listMembers() {
  return request<OrganizationMembersResponse>("/organization/members");
}

export function listInvitations() {
  return request<OrganizationInvitationsResponse>("/organization/invitations");
}

export function createInvitation(invitation: CreateInvitationRequest) {
  return request<CreateInvitationResponse>("/organization/invitations", {
    method: "POST",
    body: JSON.stringify(invitation),
  });
}

export function revokeInvitation(id: string) {
  return request<void>(`/organization/invitations/${encodeURIComponent(id)}/revoke`, { method: "POST" });
}

export function getInvitationPreview(token: string) {
  return request<InvitationPreviewResponse>(`/auth/invitations/${encodeURIComponent(token)}`);
}

export function acceptInvitation(payload: AcceptInvitationRequest) {
  return request<AuthMeResponse>("/auth/invitations/accept", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

const LOGIN_ERROR_MESSAGES: Partial<Record<ApiClientError, string>> = {
  INVALID_CREDENTIALS: "Email o contraseña incorrectos.",
  INVALID_REQUEST: "Completá email y contraseña.",
  RATE_LIMITED: "Demasiados intentos. Esperá 15 minutos y volvé a probar.",
  NETWORK_ERROR: "No pudimos conectar. Probá de nuevo en un momento.",
};

export function loginErrorMessage(error: ApiClientError): string {
  return LOGIN_ERROR_MESSAGES[error] ?? "Ocurrió un error inesperado. Probá de nuevo.";
}

const GENERIC_ERROR_MESSAGES: Partial<Record<ApiClientError, string>> = {
  INVALID_REQUEST: "Revisá los datos marcados.",
  INVALID_IMPORT_FILE: "No pudimos importar ese archivo. Revisá que sea la plantilla .xlsx de VEP Manager.",
  NOT_FOUND: "No encontramos ese cliente. Puede que no exista o que sea de otro estudio.",
  CLIENT_CUIT_TAKEN: "Ya hay un cliente con ese CUIT en el estudio.",
  MEMBER_ALREADY: "Esa persona ya es miembro de este estudio.",
  INVITATION_INVALID: "Esa invitación no es válida o ya no está disponible.",
  FORBIDDEN: "No tenés permiso para esta acción.",
  INVALID_CREDENTIALS: "Email o contraseña incorrectos.",
  NETWORK_ERROR: "No pudimos conectar. Probá de nuevo en un momento.",
};

export function apiErrorMessage(error: ApiClientError): string {
  return GENERIC_ERROR_MESSAGES[error] ?? "Ocurrió un error inesperado. Probá de nuevo.";
}
