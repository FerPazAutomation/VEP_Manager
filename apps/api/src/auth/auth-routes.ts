import type { FastifyInstance } from "fastify";
import { z } from "zod";
import type { PrismaClient } from "@vep/database";
import type { AuthMeResponse } from "@vep/shared";
import { AUDIT_ACTIONS, recordAudit } from "../audit/audit-service.js";
import type { AuthContext, AuthService } from "./auth-service.js";
import { authOf, type Guards, sendError, SESSION_COOKIE } from "./guards.js";

export type AuthRoutesOptions = {
  db: PrismaClient;
  authService: AuthService;
  guards: Guards;
  cookieSecure: boolean;
  loginRateLimit: { max: number; timeWindow: number };
};

const LoginBody = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(1).max(256),
});

function toMe({ user, organization, role }: AuthContext): AuthMeResponse {
  return { user, organization, role };
}

export async function authRoutes(app: FastifyInstance, options: AuthRoutesOptions) {
  const { db, authService, guards, cookieSecure, loginRateLimit } = options;

  app.post(
    "/auth/login",
    { config: { rateLimit: loginRateLimit } },
    async (request, reply) => {
      const parsed = LoginBody.safeParse(request.body);
      if (!parsed.success) {
        return sendError(reply, 400, { error: "INVALID_REQUEST", message: "Ingresá email y contraseña." });
      }

      // Si ya había una sesión en este navegador, se revoca: cada login emite un token nuevo.
      const previous = request.cookies[SESSION_COOKIE];
      if (previous) await authService.logout(previous);

      const result = await authService.login(parsed.data.email, parsed.data.password);
      if (!result) {
        reply.clearCookie(SESSION_COOKIE, { path: "/" });
        return sendError(reply, 401, {
          error: "INVALID_CREDENTIALS",
          message: "Email o contraseña incorrectos.",
        });
      }

      reply.setCookie(SESSION_COOKIE, result.token, {
        httpOnly: true,
        secure: cookieSecure,
        sameSite: "lax",
        path: "/",
        expires: result.expiresAt,
      });
      await recordAudit(db, {
        organizationId: result.context.organization.id,
        actorUserId: result.context.user.id,
        action: AUDIT_ACTIONS.LOGIN_SUCCESS,
        entityType: "session",
        summary: "Inicio de sesión",
      });
      return toMe(result.context);
    },
  );

  app.post("/auth/logout", async (request, reply) => {
    const token = request.cookies[SESSION_COOKIE];
    if (token) await authService.logout(token);
    reply.clearCookie(SESSION_COOKIE, { path: "/" });
    return reply.code(204).send();
  });

  app.get("/auth/me", { preHandler: guards.requireAuth }, async (request) => {
    return toMe(authOf(request));
  });
}
