import type { FastifyReply, FastifyRequest, preHandlerAsyncHookHandler } from "fastify";
import type { ApiErrorResponse, MembershipRole } from "@vep/shared";
import type { AuthContext, AuthService } from "./auth-service.js";

export const SESSION_COOKIE = "vep_session";

declare module "fastify" {
  interface FastifyRequest {
    /** Se completa en requireAuth. Las rutas protegidas leen el tenant SOLO desde acá. */
    auth: AuthContext | null;
  }
}

export function sendError(reply: FastifyReply, status: number, body: ApiErrorResponse) {
  return reply.code(status).send(body);
}

export function createGuards(authService: AuthService) {
  const requireAuth: preHandlerAsyncHookHandler = async (request, reply) => {
    const token = request.cookies[SESSION_COOKIE];
    if (!token) {
      return sendError(reply, 401, { error: "UNAUTHENTICATED", message: "Iniciá sesión para continuar." });
    }
    const context = await authService.resolveSession(token);
    if (!context) {
      reply.clearCookie(SESSION_COOKIE, { path: "/" });
      return sendError(reply, 401, {
        error: "UNAUTHENTICATED",
        message: "Iniciá sesión para continuar.",
        sessionEnded: true,
      });
    }
    request.auth = context;
  };

  /** Incluye requireAuth: usar solo este en rutas que además exigen rol. */
  function requireRole(...roles: MembershipRole[]): preHandlerAsyncHookHandler[] {
    const checkRole: preHandlerAsyncHookHandler = async (request, reply) => {
      if (!request.auth || !roles.includes(request.auth.role)) {
        return sendError(reply, 403, { error: "FORBIDDEN", message: "No tenés permiso para esta acción." });
      }
    };
    return [requireAuth, checkRole];
  }

  return { requireAuth, requireRole };
}

export type Guards = ReturnType<typeof createGuards>;

/** Solo para rutas que ya pasaron por requireAuth. */
export function authOf(request: FastifyRequest): AuthContext {
  if (!request.auth) throw new Error("authOf() usado en una ruta sin requireAuth.");
  return request.auth;
}
