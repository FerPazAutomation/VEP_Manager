import type { onRequestAsyncHookHandler } from "fastify";
import { sendError } from "../auth/guards.js";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * Defensa CSRF complementaria a SameSite=Lax: rechaza peticiones que modifican estado
 * cuando el navegador indica que vienen de otro sitio.
 */
export function createOriginCheck(allowedOrigin: string): onRequestAsyncHookHandler {
  return async (request, reply) => {
    if (SAFE_METHODS.has(request.method)) return;

    const origin = request.headers.origin;
    const fetchSite = request.headers["sec-fetch-site"];
    if (fetchSite === "cross-site" || (origin !== undefined && origin !== allowedOrigin)) {
      return sendError(reply, 403, {
        error: "CROSS_SITE_REQUEST",
        message: "Origen de la petición no permitido.",
      });
    }
  };
}
