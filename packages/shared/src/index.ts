export type HealthResponse = {
  status: "ok";
  service: "api";
};

/** Roles dentro de un estudio. Debe coincidir con el enum MembershipRole de Prisma. */
export type MembershipRole = "ORG_ADMIN" | "ACCOUNTANT";

export type LoginRequest = {
  email: string;
  password: string;
};

/** Identidad de la sesión actual: usuario + estudio activo + rol en ese estudio. */
export type AuthMeResponse = {
  user: { id: string; email: string; name: string };
  organization: { id: string; name: string };
  role: MembershipRole;
};

export type OrganizationMember = {
  userId: string;
  name: string;
  email: string;
  role: MembershipRole;
  isActive: boolean;
};

export type OrganizationMembersResponse = {
  members: OrganizationMember[];
};

export type InvitationStatus = "pending" | "expired";

export type OrganizationInvitation = {
  id: string;
  email: string;
  name: string;
  role: MembershipRole;
  status: InvitationStatus;
  expiresAt: string;
  createdAt: string;
};

export type OrganizationInvitationsResponse = {
  invitations: OrganizationInvitation[];
};

export type CreateInvitationRequest = {
  email: string;
  name: string;
  role: MembershipRole;
};

/** El token en claro viaja una sola vez, al crear la invitación. */
export type CreateInvitationResponse = {
  invitation: OrganizationInvitation;
  token: string;
};

export type InvitationPreviewResponse = {
  email: string;
  name: string;
  role: MembershipRole;
  organizationName: string;
  accountExists: boolean;
};

export type AcceptInvitationRequest = {
  token: string;
  password: string;
};

/** Medio de pago preferido (D-008). Debe coincidir con el enum PaymentMethod de Prisma. */
export type PaymentMethod = "QR" | "PAGAR" | "PAGOMISCUENTAS";

export type ClientStatusFilter = "active" | "inactive" | "all";

/** Fila del listado: el CUIT viaja enmascarado. */
export type ClientListItem = {
  id: string;
  name: string;
  cuitMasked: string;
  phone: string | null;
  email: string | null;
  preferredPaymentMethod: PaymentMethod;
  isActive: boolean;
};

export type ClientListResponse = {
  clients: ClientListItem[];
};

/** Detalle para editar: único lugar donde viaja el CUIT completo (11 dígitos). */
export type ClientDetail = {
  id: string;
  name: string;
  cuit: string;
  phone: string | null;
  email: string | null;
  preferredPaymentMethod: PaymentMethod;
  isActive: boolean;
};

export type CreateClientRequest = {
  name: string;
  cuit: string;
  /** Opcional. Vacío o null = sin celular. */
  phone?: string | null;
  /** Opcional. Vacío o null = sin email. */
  email?: string | null;
  preferredPaymentMethod: PaymentMethod;
};

export type UpdateClientRequest = Partial<CreateClientRequest> & { isActive?: boolean };

export type ClientField = "name" | "cuit" | "phone" | "email" | "preferredPaymentMethod" | "isActive";

export type ClientImportRejection = {
  row: number;
  reason: string;
};

/** Resumen de importación: nunca incluye la columna CLAVE ni el CUIT completo. */
export type ClientImportResponse = {
  created: number;
  updated: number;
  imported: number;
  rejected: number;
  rejections: ClientImportRejection[];
};

/** Instrumento a generar según el medio (D-013). */
export type PaymentInstrument = "QR" | "VEP";

/**
 * Estado de producto del panel (docs/JOB_STATES.md).
 * Mientras no hay generación, PENDIENTE pasa a ENVIADO cuando la contadora lo marca a mano.
 */
export type SimulatedBatchItemStatus = "PENDIENTE" | "ENVIADO";

/** Canal previsto, sin exponer celular ni email. */
export type ContactChannel = "PHONE" | "EMAIL" | "BOTH" | "NONE";

export type SimulatedBatchItem = {
  clientId: string;
  name: string;
  cuitMasked: string;
  preferredPaymentMethod: PaymentMethod;
  instrument: PaymentInstrument;
  contactChannel: ContactChannel;
  status: SimulatedBatchItemStatus;
};

/** OK humano del lote del mes. No implica generación. */
export type SimulatedBatchConfirmation = {
  confirmedAt: string;
  confirmedByName: string;
};

/** Vista del mes corriente armada con clientes activos. No conecta ARCA. */
export type SimulatedBatchResponse = {
  simulated: true;
  period: { year: number; month: number; label: string };
  items: SimulatedBatchItem[];
  summary: { total: number; pending: number; sent: number };
  confirmation: SimulatedBatchConfirmation | null;
};

export type AuditEvent = {
  id: string;
  action: string;
  summary: string;
  actorName: string | null;
  createdAt: string;
};

export type AuditListResponse = {
  events: AuditEvent[];
};

export type ApiErrorCode =
  | "INVALID_REQUEST"
  | "INVALID_IMPORT_FILE"
  | "INVALID_CREDENTIALS"
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CLIENT_CUIT_TAKEN"
  | "MEMBER_ALREADY"
  | "INVITATION_INVALID"
  | "CROSS_SITE_REQUEST"
  | "RATE_LIMITED";

export type ApiErrorResponse = {
  error: ApiErrorCode;
  message: string;
  /** Errores por campo de formulario, para mostrar junto a cada input. */
  fieldErrors?: Partial<Record<string, string>>;
  /** true si había cookie de sesión y ya no sirve (vencida, inactiva o revocada). */
  sessionEnded?: boolean;
};
