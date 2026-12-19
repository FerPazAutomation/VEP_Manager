import { buildApp } from "./app.js";

const port = Number(process.env.API_PORT ?? 3001);

const app = await buildApp();

try {
  await app.listen({ port, host: "127.0.0.1" });
  console.log(`API listening on http://127.0.0.1:${port}`);
} catch (error) {
  console.error(error);
  process.exit(1);
}
