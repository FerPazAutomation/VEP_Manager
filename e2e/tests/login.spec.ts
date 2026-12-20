import { expect, test } from "../src/fixtures";
import { e2ePassword } from "../src/env";
import { INVALID_CREDENTIALS_MESSAGE, INVALID_LOGIN_CASES } from "../src/data/login-cases";
import { USERS } from "../src/data/users";
import { storageStatePath } from "../src/helpers/session";

test.describe("login con credenciales inválidas", () => {
  for (const loginCase of INVALID_LOGIN_CASES) {
    test(`${loginCase.title}: mensaje genérico y sigue en el login`, async ({ loginPage }) => {
      const password = loginCase.password === "valid" ? e2ePassword() : loginCase.password;

      await loginPage.goto();
      await loginPage.login(loginCase.email, password);

      await expect(loginPage.errorAlert).toHaveText(INVALID_CREDENTIALS_MESSAGE);
      await expect(loginPage.passwordInput).toHaveValue("");
      await loginPage.expectLoaded();
    });
  }
});

test.describe("login válido por rol y estudio", () => {
  for (const user of Object.values(USERS)) {
    test(`${user.email} entra a la bienvenida de su estudio`, async ({ loginPage, welcomePage }) => {
      await loginPage.goto();
      await loginPage.login(user.email, e2ePassword());

      await welcomePage.expectLoaded();
      await expect(welcomePage.greeting).toHaveText(`Hola, ${user.firstName}`);
      await expect(welcomePage.text(user.organization)).toBeVisible();
      await expect(welcomePage.text(user.roleLabel)).toBeVisible();
    });
  }

  test("el email se acepta con mayúsculas y espacios", async ({ loginPage, welcomePage }) => {
    await loginPage.goto();
    await loginPage.login(`  ${USERS.accountant.email.toUpperCase()} `, e2ePassword());
    await welcomePage.expectLoaded();
  });
});

test.describe("con sesión iniciada", () => {
  test.use({ storageState: storageStatePath("accountant") });

  test("ir a /login redirige a la bienvenida", async ({ page, welcomePage }) => {
    await page.goto("/login");
    await welcomePage.expectLoaded();
  });
});
