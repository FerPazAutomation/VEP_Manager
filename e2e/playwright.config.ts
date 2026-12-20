import { defineConfig, devices } from "@playwright/test";
import { E2E_API_PORT, E2E_API_URL, E2E_DATABASE_URL, E2E_WEB_PORT, E2E_WEB_URL } from "./src/env";

export default defineConfig({
  testDir: "./tests",
  globalSetup: "./global-setup.ts",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { open: "never" }]],

  use: {
    baseURL: E2E_WEB_URL,
    locale: "es-AR",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },

  projects: [
    // Login una vez por rol y guarda la sesión en playwright/.auth (ignorado por git).
    { name: "setup", testMatch: /.*\.setup\.ts/ },
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
      dependencies: ["setup"],
    },
  ],

  webServer: [
    {
      name: "api",
      command: "pnpm --filter @vep/api exec tsx src/server.ts",
      cwd: "..",
      url: `${E2E_API_URL}/health`,
      reuseExistingServer: false,
      timeout: 60_000,
      env: {
        APP_ENV: "e2e",
        API_PORT: String(E2E_API_PORT),
        DATABASE_URL: E2E_DATABASE_URL,
        WEB_ORIGIN: E2E_WEB_URL,
        LOGIN_RATE_LIMIT_MAX: "1000",
      },
    },
    {
      name: "web",
      command: `pnpm --filter @vep/web exec astro dev --port ${E2E_WEB_PORT}`,
      cwd: "..",
      url: `${E2E_WEB_URL}/login`,
      reuseExistingServer: false,
      timeout: 60_000,
      env: {
        API_PROXY_TARGET: E2E_API_URL,
        ASTRO_DEV_TOOLBAR: "false",
        ASTRO_TELEMETRY_DISABLED: "1",
      },
    },
  ],
});
