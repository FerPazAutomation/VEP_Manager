import { INACTIVE_USER_EMAIL, USERS } from "./users";

export const INVALID_CREDENTIALS_MESSAGE = "Email o contraseña incorrectos.";

export type InvalidLoginCase = {
  title: string;
  email: string;
  /** "valid" = usar la contraseña correcta de la corrida. */
  password: string | "valid";
};

/** Todos deben mostrar el MISMO mensaje genérico (no revelar qué emails existen). */
export const INVALID_LOGIN_CASES: InvalidLoginCase[] = [
  { title: "contraseña incorrecta", email: USERS.accountant.email, password: "no-es-la-contraseña" },
  { title: "email inexistente", email: "nadie@e2e-demo.test", password: "valid" },
  { title: "usuario desactivado", email: INACTIVE_USER_EMAIL, password: "valid" },
];
