import { expect, test } from "../src/fixtures";
import { ROLES_WITH_SAVED_SESSION, USERS } from "../src/data/users";
import { getSessionCookie, storageStatePath } from "../src/helpers/session";

const UPCOMING_MODULES = ["Seguimiento"];

for (const key of ROLES_WITH_SAVED_SESSION) {
  const user = USERS[key];

  test.describe(`bienvenida de ${key}`, () => {
    test.use({ storageState: storageStatePath(key) });

    test("muestra saludo, estudio, rol y email", async ({ welcomePage }) => {
      await welcomePage.goto();
      await expect(welcomePage.greeting).toHaveText(`Hola, ${user.firstName}`);
      await expect(welcomePage.text(user.organization)).toBeVisible();
      await expect(welcomePage.text(user.roleLabel)).toBeVisible();
      await expect(welcomePage.text(user.email)).toBeVisible();
    });

    test("ofrece el acceso a clientes y lista los próximos módulos", async ({ welcomePage, clientsPage, batchPage }) => {
      await welcomePage.goto();
      await expect(welcomePage.availableSection.getByRole("heading", { name: "Clientes" })).toBeVisible();
      await expect(welcomePage.availableSection.getByText("Este panel todavía no genera VEP ni QR.")).toBeVisible();
      await expect(welcomePage.availableSection.getByRole("heading", { name: "Lote del mes" })).toBeVisible();
      await expect(welcomePage.availableSection.getByRole("heading", { name: "Actividad" })).toBeVisible();
      if (key === "admin") {
        await expect(welcomePage.availableSection.getByRole("heading", { name: "Miembros" })).toBeVisible();
      } else {
        await expect(welcomePage.availableSection.getByRole("heading", { name: "Miembros" })).toHaveCount(0);
      }
      await welcomePage.clientsLink.click();
      await clientsPage.expectLoaded();
      await welcomePage.goto();
      await welcomePage.availableSection.getByRole("link", { name: "Ir al lote" }).click();
      await batchPage.expectLoaded();
      await welcomePage.goto();
      await expect(welcomePage.upcomingTitles).toHaveText(UPCOMING_MODULES);
    });
  });
}

test.describe("seguridad de la cookie de sesión", () => {
  test.use({ storageState: storageStatePath("accountant") });

  test("es HttpOnly, SameSite=Lax y JavaScript no puede leerla", async ({ page, welcomePage }) => {
    await welcomePage.goto();

    const cookie = await getSessionCookie(page.context());
    expect(cookie).toMatchObject({ httpOnly: true, sameSite: "Lax", path: "/", secure: false });

    const visibleToJs = await page.evaluate(() => document.cookie);
    expect(visibleToJs).not.toContain("vep_session");
  });
});
