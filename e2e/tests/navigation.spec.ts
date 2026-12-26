import { expect, test } from "../src/fixtures";
import { E2E_WEB_URL } from "../src/env";
import { SESSION_COOKIE } from "../src/helpers/session";

test.describe("navegación sin sesión", () => {
  test("la raíz lleva al login sin aviso de sesión terminada", async ({ page, loginPage }) => {
    await page.goto("/");
    await loginPage.expectLoaded();
    await expect(page).toHaveURL(/\/login$/);
    await expect(loginPage.sessionNotice).toBeHidden();
  });

  test("entrar directo a /bienvenida lleva al login sin aviso", async ({ page, loginPage }) => {
    await page.goto("/bienvenida");
    await loginPage.expectLoaded();
    await expect(page).toHaveURL(/\/login$/);
    await expect(loginPage.sessionNotice).toBeHidden();
  });

  test("el login no muestra aviso si se entra directamente", async ({ loginPage }) => {
    await loginPage.goto();
    await expect(loginPage.sessionNotice).toBeHidden();
  });

  test("entrar directo a /clientes lleva al login sin aviso", async ({ page, loginPage }) => {
    await page.goto("/clientes");
    await loginPage.expectLoaded();
    await expect(page).toHaveURL(/\/login$/);
    await expect(loginPage.sessionNotice).toBeHidden();
  });

  test("entrar directo a /lotes lleva al login sin aviso", async ({ page, loginPage }) => {
    await page.goto("/lotes");
    await loginPage.expectLoaded();
    await expect(page).toHaveURL(/\/login$/);
    await expect(loginPage.sessionNotice).toBeHidden();
  });

  test("entrar directo a /auditoria lleva al login sin aviso", async ({ page, loginPage }) => {
    await page.goto("/auditoria");
    await loginPage.expectLoaded();
    await expect(page).toHaveURL(/\/login$/);
    await expect(loginPage.sessionNotice).toBeHidden();
  });

  test("entrar directo a /clientes/nuevo lleva al login sin aviso", async ({ page, loginPage }) => {
    await page.goto("/clientes/nuevo");
    await loginPage.expectLoaded();
    await expect(page).toHaveURL(/\/login$/);
    await expect(loginPage.sessionNotice).toBeHidden();
  });

  test("entrar directo a /miembros lleva al login sin aviso", async ({ page, loginPage }) => {
    await page.goto("/miembros");
    await loginPage.expectLoaded();
    await expect(page).toHaveURL(/\/login$/);
    await expect(loginPage.sessionNotice).toBeHidden();
  });

  test("entrar directo a /clientes/editar lleva al login sin aviso", async ({ page, loginPage }) => {
    await page.goto("/clientes/editar?id=cli_e2e_almacen");
    await loginPage.expectLoaded();
    await expect(page).toHaveURL(/\/login$/);
    await expect(loginPage.sessionNotice).toBeHidden();
  });

  test("si había una cookie de sesión que ya no sirve, muestra el aviso", async ({ context, page, loginPage }) => {
    await context.addCookies([
      { name: SESSION_COOKIE, value: "sesion-ficticia-vencida", url: E2E_WEB_URL },
    ]);
    await page.goto("/bienvenida");
    await loginPage.expectLoaded();
    await expect(page).toHaveURL(/\/login\?motivo=sesion/);
    await expect(loginPage.sessionNotice).toBeVisible();
  });

  test("en /login, una cookie de sesión que ya no sirve también muestra el aviso", async ({
    context,
    loginPage,
  }) => {
    await context.addCookies([
      { name: SESSION_COOKIE, value: "sesion-ficticia-vencida", url: E2E_WEB_URL },
    ]);
    await loginPage.goto();
    await expect(loginPage.sessionNotice).toBeVisible();
  });
});
