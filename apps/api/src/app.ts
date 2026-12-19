import cookie from "@fastify/cookie";
import cors from "@fastify/cors";
import rateLimit from "@fastify/rate-limit";
import Fastify, { type FastifyError } from "fastify";
import type { PrismaClient } from "@vep/database";
import type { ApiErrorResponse, HealthResponse } from "@vep/shared";
import { authRoutes } from "./auth/auth-routes.js";
import {
  createAuthService,
  DEFAULT_IDLE_TIMEOUT_MS,
  DEFAULT_SESSION_TTL_MS,
} from "./auth/auth-service.js";
import { createGuards } from "./auth/guards.js";
import { organizationRoutes } from "./organization/organization-routes.js";
import { createOriginCheck } from "./security/origin-check.js";

export type BuildAppOptions = {
  /** Cliente Prisma. Por defecto, el singleton de @vep/database (DATABASE_URL). */
  db?: PrismaClient;
  webOrigin?: string;
  /** Por defecto true salvo APP_ENV=local (sin HTTPS en desarrollo). */
  cookieSecure?: boolean;
  sessionTtlMs?: number;
  idleTimeoutMs?: number;
  loginRateLimit?: { max: number; timeWindow: number };
};

export async function buildApp(options: BuildAppOptions = {}) {
  const app = Fastify({ logger: false });
  const webOrigin = options.webOrigin ?? process.env.WEB_ORIGIN ?? "http://localhost:4321";
  const db = options.db ?? (await import("@vep/database")).prisma;
  const cookieSecure = options.cookieSecure ?? process.env.APP_ENV !== "local";

  await app.register(cors, { origin: webOrigin, credentials: true });
  await app.register(cookie);
  await app.register(rateLimit, {
    global: false,
    errorResponseBuilder: (): ApiErrorResponse & { statusCode: number } => ({
      statusCode: 429,
      error: "RATE_LIMITED",
      message: "Demasiados intentos. Esperá unos minutos y volvé a probar.",
    }),
  });

  app.decorateRequest("auth", null);
  app.addHook("onRequest", createOriginCheck(webOrigin));
  app.addHook("onSend", async (_request, reply) => {
    reply.header("cache-control", "no-store");
  });

  // Errores inesperados: nunca devolver detalles internos al navegador.
  app.setErrorHandler((error: FastifyError, _request, reply) => {
    const status = error.statusCode ?? 500;
    if (status < 500) return reply.code(status).send(error);
    console.error(error);
    return reply.code(500).send({ error: "INTERNAL_ERROR", message: "Error inesperado." });
  });

  const authService = createAuthService(db, {
    sessionTtlMs: options.sessionTtlMs ?? DEFAULT_SESSION_TTL_MS,
    idleTimeoutMs: options.idleTimeoutMs ?? DEFAULT_IDLE_TIMEOUT_MS,
  });
  const guards = createGuards(authService);

  app.get("/health", async (): Promise<HealthResponse> => {
    return { status: "ok", service: "api" };
  });

  await app.register(authRoutes, {
    authService,
    guards,
    cookieSecure,
    loginRateLimit: options.loginRateLimit ?? { max: 5, timeWindow: 15 * 60 * 1000 },
  });
  await app.register(organizationRoutes, { db, guards });

  return app;
}
