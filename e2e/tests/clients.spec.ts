import { expect, test } from "../src/fixtures";
import {
  CLIENT_MESSAGES,
  DEMO_ACTIVE_CLIENTS,
  DEMO_INACTIVE_CLIENT,
  INVALID_CLIENT_CASES,
  OTHER_ORG_CLIENT_ID,
  OTHER_ORG_CLIENT_NAME,
} from "../src/data/clients";
import { USERS } from "../src/data/users";
import { createClientViaApi, uniqueClientName, uniqueCuit } from "../src/helpers/clients";
import { storageStatePath } from "../src/helpers/session";
import { e2ePassword } from "../src/env";

test.describe("listado de clientes", () => {
  test.use({ storageState: storageStatePath("accountant") });

  test("muestra los activos del estudio con CUIT enmascarado y sin clientes de otro estudio", async ({
    page,
    clientsPage,
  }) => {
    await clientsPage.goto();
    await expect(page.getByText("En el listado el CUIT se muestra oculto. Al editar se ve completo.")).toBeVisible();

    for (const client of DEMO_ACTIVE_CLIENTS) {
      const row = clientsPage.row(client.name);
      await expect(row).toBeVisible();
      await expect(row.getByRole("cell", { name: client.cuitMasked })).toBeVisible();
      await expect(row.getByRole("cell", { name: client.paymentLabel })).toBeVisible();
      if (client.email) await expect(row.getByRole("cell", { name: client.email })).toBeVisible();
      await expect(page.getByText(client.cuit, { exact: true })).toHaveCount(0);
    }

    await expect(clientsPage.row(DEMO_INACTIVE_CLIENT.name)).toHaveCount(0);
    await expect(page.getByText(OTHER_ORG_CLIENT_NAME)).toHaveCount(0);
  });

  test("el filtro Inactivos muestra solo los desactivados", async ({ clientsPage }) => {
    await clientsPage.goto();
    await clientsPage.filterBy("Inactivos");

    await expect(clientsPage.row(DEMO_INACTIVE_CLIENT.name)).toBeVisible();
    for (const client of DEMO_ACTIVE_CLIENTS) {
      await expect(clientsPage.row(client.name)).toHaveCount(0);
    }
  });

  test("el filtro Todos muestra activos e inactivos del estudio, sin el otro tenant", async ({
    page,
    clientsPage,
  }) => {
    await clientsPage.goto();
    await clientsPage.filterBy("Todos");

    for (const client of DEMO_ACTIVE_CLIENTS) {
      await expect(clientsPage.row(client.name)).toBeVisible();
    }
    await expect(clientsPage.row(DEMO_INACTIVE_CLIENT.name)).toBeVisible();
    await expect(page.getByText(OTHER_ORG_CLIENT_NAME)).toHaveCount(0);
  });
});

test.describe("aislamiento entre estudios", () => {
  test("la contadora de Norte no ve clientes del estudio Demo", async ({ page, loginPage, welcomePage, clientsPage }) => {
    await loginPage.goto();
    await loginPage.login(USERS.otherOrgAccountant.email, e2ePassword());
    await welcomePage.expectLoaded();

    await clientsPage.goto();
    await expect(clientsPage.row(OTHER_ORG_CLIENT_NAME)).toBeVisible();
    await expect(page.getByText(DEMO_ACTIVE_CLIENTS[0].name)).toHaveCount(0);
  });

  test("editar un cliente de otro estudio muestra no encontrado", async ({
    loginPage,
    welcomePage,
    clientFormPage,
  }) => {
    await loginPage.goto();
    await loginPage.login(USERS.otherOrgAccountant.email, e2ePassword());
    await welcomePage.expectLoaded();

    await clientFormPage.gotoEdit(DEMO_ACTIVE_CLIENTS[0].id);
    await expect(clientFormPage.errorAlert).toHaveText(CLIENT_MESSAGES.notFound);
    await expect(clientFormPage.nameInput).toHaveCount(0);
  });

  test.describe("con sesión del estudio Demo", () => {
    test.use({ storageState: storageStatePath("accountant") });

    test("la contadora Demo no puede abrir el cliente del estudio Norte", async ({ clientFormPage }) => {
      await clientFormPage.gotoEdit(OTHER_ORG_CLIENT_ID);
      await expect(clientFormPage.errorAlert).toHaveText(CLIENT_MESSAGES.notFound);
      await expect(clientFormPage.nameInput).toHaveCount(0);
    });
  });
});

test.describe("alta de cliente", () => {
  test.use({ storageState: storageStatePath("accountant") });

  test("crea un cliente válido y aparece en el listado", async ({ clientsPage, clientFormPage }) => {
    const name = uniqueClientName("Alta E2E");
    await clientFormPage.gotoNew();
    await clientFormPage.fill({
      name,
      cuit: uniqueCuit(),
      phone: "11 1234-5678",
      email: "alta.e2e@ficticio.test",
      paymentLabel: "PAGAR (Red Link)",
    });
    await clientFormPage.save();

    await clientsPage.expectLoaded();
    await expect(clientsPage.notice).toHaveText("Cliente creado.");
    await expect(clientsPage.row(name)).toBeVisible();
    await expect(clientsPage.row(name).getByRole("cell", { name: "PAGAR (Red Link)" })).toBeVisible();
    await expect(clientsPage.row(name).getByRole("cell", { name: "+5491112345678" })).toBeVisible();
    await expect(clientsPage.row(name).getByRole("cell", { name: "alta.e2e@ficticio.test" })).toBeVisible();
  });

  for (const invalid of INVALID_CLIENT_CASES) {
    test(`rechaza ${invalid.title} y no crea el cliente`, async ({ page, clientsPage, clientFormPage }) => {
      const name = invalid.values.name === "" ? "" : uniqueClientName(`Invalido ${invalid.title}`);
      await clientFormPage.gotoNew();
      await clientFormPage.fill({ ...invalid.values, name });
      await clientFormPage.save();

      await clientFormPage.expectFieldError(invalid.field, invalid.message);
      await expect(page).toHaveURL(/\/clientes\/nuevo/);

      if (name) {
        await clientsPage.goto();
        await expect(clientsPage.row(name)).toHaveCount(0);
      }
    });
  }

  test("rechaza un CUIT que ya existe en el mismo estudio y no crea otro cliente", async ({
    page,
    clientsPage,
    clientFormPage,
  }) => {
    const name = uniqueClientName("Duplicado E2E");
    await clientFormPage.gotoNew();
    await clientFormPage.fill({
      name,
      cuit: DEMO_ACTIVE_CLIENTS[0].cuit,
      paymentLabel: "Pago con QR",
    });
    await clientFormPage.save();

    await clientFormPage.expectFieldError("cuit", CLIENT_MESSAGES.cuitTaken);
    await expect(page).toHaveURL(/\/clientes\/nuevo/);
    await clientsPage.goto();
    await expect(clientsPage.row(name)).toHaveCount(0);
  });
});

test.describe("edición de cliente", () => {
  test.use({ storageState: storageStatePath("admin") });

  test("cambia el medio de pago preferido y se ve en el listado", async ({
    page,
    clientsPage,
    clientFormPage,
  }) => {
    const name = uniqueClientName("Edicion E2E");
    const created = await createClientViaApi(page, {
      name,
      cuit: uniqueCuit(),
      preferredPaymentMethod: "QR",
    });

    await clientFormPage.gotoEdit(created.id);
    await clientFormPage.expectLoaded("Editar cliente");
    await expect(clientFormPage.paymentOption("Pago con QR")).toBeChecked();

    await clientFormPage.fill({ paymentLabel: "PagoMisCuentas (Banelco)" });
    await clientFormPage.save();

    await clientsPage.expectLoaded();
    await expect(clientsPage.notice).toHaveText("Cambios guardados.");
    await expect(clientsPage.row(name).getByRole("cell", { name: "PagoMisCuentas (Banelco)" })).toBeVisible();
  });

  test("rechaza un nombre vacío al editar y no cambia el listado", async ({ page, clientsPage, clientFormPage }) => {
    const name = uniqueClientName("Edicion invalida");
    const created = await createClientViaApi(page, {
      name,
      cuit: uniqueCuit(),
      preferredPaymentMethod: "QR",
    });

    await clientFormPage.gotoEdit(created.id);
    await clientFormPage.expectLoaded("Editar cliente");
    await clientFormPage.fill({ name: "" });
    await clientFormPage.save();

    await clientFormPage.expectFieldError("name", CLIENT_MESSAGES.nameRequired);
    await expect(page).toHaveURL(/\/clientes\/editar/);
    await clientsPage.goto();
    await expect(clientsPage.row(name)).toBeVisible();
  });

  test("desactivar saca al cliente de activos y reactivar lo vuelve a mostrar", async ({
    page,
    clientsPage,
    clientFormPage,
  }) => {
    const name = uniqueClientName("Baja E2E");
    const created = await createClientViaApi(page, {
      name,
      cuit: uniqueCuit(),
      preferredPaymentMethod: "PAGAR",
    });

    await clientFormPage.gotoEdit(created.id);
    await clientFormPage.expectLoaded("Editar cliente");
    await clientFormPage.toggleActiveButton.click();
    await expect(clientFormPage.notice).toHaveText("Cliente desactivado. Ya no aparece en la lista de activos.");

    await clientsPage.goto();
    await expect(clientsPage.row(DEMO_ACTIVE_CLIENTS[0].name)).toBeVisible();
    await expect(clientsPage.row(name)).toHaveCount(0);
    await clientsPage.filterBy("Inactivos");
    await expect(clientsPage.row(name)).toBeVisible();

    await clientFormPage.gotoEdit(created.id);
    await clientFormPage.expectLoaded("Editar cliente");
    await clientFormPage.toggleActiveButton.click();
    await expect(clientFormPage.notice).toHaveText("Cliente reactivado.");

    await clientsPage.goto();
    await expect(clientsPage.row(name)).toBeVisible();
  });
});
