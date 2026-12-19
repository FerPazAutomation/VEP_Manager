import cors from "@fastify/cors";
import Fastify from "fastify";
import type { HealthResponse } from "@vep/shared";

export async function buildApp() {
  const app = Fastify({ logger: false });
  const webOrigin = process.env.WEB_ORIGIN ?? "http://localhost:4321";

  await app.register(cors, {
    origin: webOrigin,
  });

  app.get("/health", async (): Promise<HealthResponse> => {
    return { status: "ok", service: "api" };
  });

  return app;
}
