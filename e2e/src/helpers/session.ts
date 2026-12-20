import type { BrowserContext } from "@playwright/test";
import type { UserKey } from "../data/users";

export const SESSION_COOKIE = "vep_session";

/** Archivo de sesión guardada por el proyecto `setup` (carpeta ignorada por git). */
export function storageStatePath(user: UserKey): string {
  return `playwright/.auth/${user}.json`;
}

export async function getSessionCookie(context: BrowserContext) {
  const cookies = await context.cookies();
  return cookies.find((c) => c.name === SESSION_COOKIE);
}
