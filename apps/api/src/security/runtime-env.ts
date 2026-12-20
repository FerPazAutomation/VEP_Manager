/** Cookie Secure: apagada solo en HTTP local y en Playwright. */
export function cookieSecureForEnv(appEnv: string | undefined): boolean {
  return appEnv !== "local" && appEnv !== "e2e";
}

const RATE_LIMIT_OVERRIDE_ENVS = new Set(["e2e", "test"]);

/**
 * Override de intentos de login. Solo en ambientes de prueba (allowlist).
 * En producción, local o cualquier otro APP_ENV se ignora y queda el tope de 5 / 15 min.
 */
export function resolveLoginRateLimit(
  appEnv: string | undefined,
  rawMax: string | undefined,
): { max: number; timeWindow: number } | undefined {
  if (!appEnv || !RATE_LIMIT_OVERRIDE_ENVS.has(appEnv)) return undefined;
  const max = Number(rawMax);
  if (!Number.isInteger(max) || max <= 0) return undefined;
  return { max, timeWindow: 15 * 60 * 1000 };
}
