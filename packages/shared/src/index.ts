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

export type ApiErrorCode =
  | "INVALID_REQUEST"
  | "INVALID_CREDENTIALS"
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "CROSS_SITE_REQUEST"
  | "RATE_LIMITED";

export type ApiErrorResponse = {
  error: ApiErrorCode;
  message: string;
};
