import { expect, test } from "../src/fixtures";
import { DEMO_ACTIVE_CLIENTS, DEMO_INACTIVE_CLIENT, OTHER_ORG_CLIENT_NAME } from "../src/data/clients";
import { createClientViaApi, uniqueClientName, uniqueCuit } from "../src/helpers/clients";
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
    await expect(page.getByRole("button", { name: /generar|procesar/i })).toHaveCount(0);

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

  test("confirma el lote de su estudio y no toca el del estudio demo", async ({
    page,
    loginPage,
    welcomePage,
    batchPage,
  }) => {
    await loginPage.goto();
    await loginPage.login(USERS.otherOrgAccountant.email, e2ePassword());
    await welcomePage.expectLoaded();

    await batchPage.goto();
    await batchPage.confirmButton.click();
    await expect(batchPage.confirmedNotice).toBeVisible();
    await expect(page.getByRole("button", { name: /generar|procesar/i })).toHaveCount(0);
    await expect(batchPage.row(OTHER_ORG_CLIENT_NAME).getByText("Pendiente")).toBeVisible();
  });
});

test.describe("marcar envío a mano", () => {
  test.use({ storageState: storageStatePath("accountant") });

  test("después de confirmar, marca enviado y muestra el canal de contacto", async ({ page, batchPage }) => {
    const name = uniqueClientName("Envío");
    await createClientViaApi(page, {
      name,
      cuit: uniqueCuit(),
      phone: "11 1234-5678",
      email: "envio.e2e@ficticio.test",
      preferredPaymentMethod: "QR",
    });

    await batchPage.goto();
    if (await batchPage.confirmButton.isVisible()) {
      await batchPage.confirmButton.click();
      await expect(batchPage.confirmedNotice).toBeVisible();
    }

    const row = batchPage.row(name);
    await expect(row.getByRole("cell", { name: "Celular y email" })).toBeVisible();
    await expect(row.getByText("Pendiente")).toBeVisible();
    await batchPage.markSentButton(name).click();
    await expect(row.getByText("Enviado")).toBeVisible();
    await expect(batchPage.markSentButton(name)).toHaveCount(0);
    await expect(page.getByText("11 1234-5678")).toHaveCount(0);
    await expect(page.getByText("envio.e2e@ficticio.test")).toHaveCount(0);
  });
});
