import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globalSetup: ["./src/test-support/global-setup.ts"],
    // Los tests comparten una sola base: correrlos en serie evita interferencias.
    fileParallelism: false,
  },
});
