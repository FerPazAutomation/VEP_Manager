/**
 * Usuarios ficticios sembrados por apps/api/src/scripts/seed-e2e.ts.
 * Si cambiás algo acá, cambialo también en el seed.
 */
export type UserKey = "admin" | "accountant" | "otherOrgAccountant";

export type E2EUser = {
  key: UserKey;
  email: string;
  firstName: string;
  organization: string;
  roleLabel: string;
};

export const USERS: Record<UserKey, E2EUser> = {
  admin: {
    key: "admin",
    email: "admin@e2e-demo.test",
    firstName: "Ana",
    organization: "Estudio E2E Demo (ficticio)",
    roleLabel: "Administración del estudio",
  },
  accountant: {
    key: "accountant",
    email: "contadora@e2e-demo.test",
    firstName: "Carla",
    organization: "Estudio E2E Demo (ficticio)",
    roleLabel: "Contador/a",
  },
  otherOrgAccountant: {
    key: "otherOrgAccountant",
    email: "contadora@e2e-norte.test",
    firstName: "Nora",
    organization: "Estudio E2E Norte (ficticio)",
    roleLabel: "Contador/a",
  },
};

/** Usuario desactivado: existe en la base pero no puede ingresar. */
export const INACTIVE_USER_EMAIL = "baja@e2e-demo.test";

/** Roles con sesión guardada por el proyecto `setup` (storageState). */
export const ROLES_WITH_SAVED_SESSION: UserKey[] = ["admin", "accountant"];
