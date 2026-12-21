import { expect, test } from "../src/fixtures";
import { storageStatePath } from "../src/helpers/session";

test.describe("invitar miembros", () => {
  test.use({ storageState: storageStatePath("admin") });

  test("el admin crea un enlace y la persona invitada entra al estudio", async ({ page, membersPage, welcomePage }) => {
    const email = `invitada-${Date.now()}@e2e-demo.test`;
    await membersPage.goto();
    await membersPage.invite({ name: "Invitada E2E", email, roleLabel: "Contador/a" });
    const inviteUrl = await membersPage.inviteUrl();

    await page.context().clearCookies();
    await page.goto(inviteUrl);
    await expect(page.getByRole("heading", { name: "Sumate al estudio" })).toBeVisible();
    await page.getByLabel("Elegí una contraseña").fill("clave-invitada-e2e");
    await page.getByLabel("Repetí la contraseña").fill("clave-invitada-e2e");
    await page.getByRole("button", { name: "Aceptar invitación" }).click();

    await welcomePage.expectLoaded();
    await expect(welcomePage.greeting).toHaveText("Hola, Invitada");
    await expect(welcomePage.text("Estudio E2E Demo (ficticio)")).toBeVisible();
    await expect(welcomePage.text("Contador/a")).toBeVisible();
  });
});

test.describe("permisos de miembros", () => {
  test.use({ storageState: storageStatePath("accountant") });

  test("la contadora no puede abrir la gestión de miembros", async ({ page }) => {
    await page.goto("/miembros");
    await expect(page.getByRole("alert")).toHaveText("Solo la administración del estudio puede invitar miembros.");
  });
});

