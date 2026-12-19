import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globalSetup: ["../../packages/database/src/test-support/global-setup.ts"],
    // Los tests de integración comparten la base vep_manager_test: correrlos en serie.
    fileParallelism: false,
  },
});
