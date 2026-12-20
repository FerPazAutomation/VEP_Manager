import { expect, test } from "../src/fixtures";
import { E2E_WEB_URL, e2ePassword } from "../src/env";
import { USERS } from "../src/data/users";
import { getSessionCookie } from "../src/helpers/session";

// Estos tests NO usan la sesión guardada: cerrarla la revocaría para los demás tests.
test.describe("cerrar sesión", () => {
  test.beforeEach(async ({ loginPage, welcomePage }) => {
    await loginPage.goto();
    await loginPage.login(USERS.admin.email, e2ePassword());
    await welcomePage.expectLoaded();
  });

  test("vuelve al login y la bienvenida deja de estar accesible", async ({ page, loginPage, welcomePage }) => {
    await welcomePage.logout();
    await loginPage.expectLoaded();

    await page.goto("/bienvenida");
    await loginPage.expectLoaded();
    await expect(loginPage.sessionNotice).toBeHidden();
  });

  test("la cookie anterior queda revocada aunque alguien la haya copiado", async ({
    browser,
    page,
    welcomePage,
  }) => {
    const copiedCookie = await getSessionCookie(page.context());
    expect(copiedCookie).toBeDefined();

    await welcomePage.logout();

    const otherContext = await browser.newContext();
    try {
      await otherContext.addCookies([copiedCookie!]);
      const otherPage = await otherContext.newPage();
      // Un contexto creado a mano no hereda baseURL de la config.
      await otherPage.goto(`${E2E_WEB_URL}/bienvenida`);
      await expect(otherPage).toHaveURL(/\/login\?motivo=sesion/);
      await expect(otherPage.getByText("Tu sesión terminó o no está activa")).toBeVisible();
      expect((await otherContext.request.get(`${E2E_WEB_URL}/api/auth/me`)).status()).toBe(401);
    } finally {
      await otherContext.close();
    }
  });
});
