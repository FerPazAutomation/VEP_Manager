import { defineConfig } from "vitest/config";

// Config propia (sin getViteConfig de Astro): estos tests cubren lógica en src/lib, no páginas.
export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
    environment: "node",
  },
});
