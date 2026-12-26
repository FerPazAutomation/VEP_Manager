import { expect, test } from "../src/fixtures";
import { DEMO_ACTIVE_CLIENTS, DEMO_INACTIVE_CLIENT, OTHER_ORG_CLIENT_NAME } from "../src/data/clients";
import { USERS } from "../src/data/users";
import { e2ePassword } from "../src/env";
import { storageStatePath } from "../src/helpers/session";

test.describe("lote simulado del estudio demo", () => {
  test.use({ storageState: storageStatePath("accountant") });

  test("muestra el lote del mes con clientes activos, CUIT enmascarado y sin ARCA", async ({ page, batchPage }) => {
    await batchPage.goto();
    await expect(batchPage.simulationNotice).toBeVisible();
    await expect(page.getByText("Este panel todavía no genera VEP ni QR")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Período" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Clientes del lote" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Pendientes" })).toBeVisible();
    await expect(page.getByRole("button", { name: /generar|procesar|enviar/i })).toHaveCount(0);

    for (const client of DEMO_ACTIVE_CLIENTS) {
      const row = batchPage.row(client.name);
      await expect(row).toBeVisible();
      await expect(row.getByRole("cell", { name: client.cuitMasked })).toBeVisible();
      await expect(row.getByRole("cell", { name: client.paymentLabel })).toBeVisible();
      await expect(row.getByText("Pendiente")).toBeVisible();
      await expect(page.getByText(client.cuit, { exact: true })).toHaveCount(0);
    }

    await expect(batchPage.row(DEMO_ACTIVE_CLIENTS[0].name).getByRole("cell", { name: "QR", exact: true })).toBeVisible();
    await expect(batchPage.row(DEMO_ACTIVE_CLIENTS[1].name).getByRole("cell", { name: "VEP", exact: true })).toBeVisible();
    await expect(batchPage.row(DEMO_INACTIVE_CLIENT.name)).toHaveCount(0);
    await expect(page.getByText(OTHER_ORG_CLIENT_NAME)).toHaveCount(0);
  });
});

test.describe("lote simulado de otro estudio", () => {
  test("solo ve los clientes de su estudio", async ({ page, loginPage, welcomePage, batchPage }) => {
    await loginPage.goto();
    await loginPage.login(USERS.otherOrgAccountant.email, e2ePassword());
    await welcomePage.expectLoaded();

    await batchPage.goto();
    await expect(batchPage.row(OTHER_ORG_CLIENT_NAME)).toBeVisible();
    for (const client of DEMO_ACTIVE_CLIENTS) {
      await expect(page.getByText(client.name)).toHaveCount(0);
    }
  });
});
