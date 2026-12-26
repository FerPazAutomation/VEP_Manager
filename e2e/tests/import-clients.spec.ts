import { expect, test } from "../src/fixtures";
import { DEMO_ACTIVE_CLIENTS, OTHER_ORG_CLIENT_NAME } from "../src/data/clients";
import { USERS } from "../src/data/users";
import { createClientViaApi, uniqueClientName, uniqueCuit } from "../src/helpers/clients";
import { storageStatePath } from "../src/helpers/session";
import {
  IMPORT_HEADERS,
  IMPORT_HEADERS_WITH_CLAVE,
  IMPORT_HEADERS_WITH_EMAIL,
  writeImportWorkbook,
} from "../src/helpers/xlsx";
import { e2ePassword } from "../src/env";

test.describe("importar clientes desde Excel", () => {
  test.use({ storageState: storageStatePath("accountant") });

  test("flujo feliz: importa clientes ficticios y aparecen con CUIT enmascarado", async ({ page, clientsPage }) => {
    const name = uniqueClientName("Import E2E");
    const cuit = uniqueCuit();
    const file = await writeImportWorkbook([
      [...IMPORT_HEADERS_WITH_CLAVE],
      [name, cuit, "", "QR", "11 1234-5678"],
    ]);

    await clientsPage.goto();
    await expect(clientsPage.templateLink).toBeVisible();
    await clientsPage.importExcel(file);

    await expect(clientsPage.importSummary).toBeVisible();
    await expect(page.getByText("Importadas: 1 (nuevas: 1, actualizadas: 0). Rechazadas: 0.")).toBeVisible();
    await clientsPage.expectListReady();
    await expect(clientsPage.row(name)).toBeVisible();
    await expect(clientsPage.row(name).getByRole("cell", { name: "Pago con QR" })).toBeVisible();
    await expect(page.getByText(cuit.replace(/\D/g, ""), { exact: true })).toHaveCount(0);
  });

  test("si el CUIT ya existe, actualiza el cliente y no crea otro", async ({ page, clientsPage }) => {
    const original = uniqueClientName("Antes import");
    const updated = uniqueClientName("Despues import");
    const cuit = uniqueCuit();
    await createClientViaApi(page, { name: original, cuit, preferredPaymentMethod: "QR" });

    const file = await writeImportWorkbook([
      [...IMPORT_HEADERS],
      [updated, cuit, "LINK", ""],
    ]);

    await clientsPage.goto();
    await clientsPage.importExcel(file);
    await expect(page.getByText("Importadas: 1 (nuevas: 0, actualizadas: 1). Rechazadas: 0.")).toBeVisible();
    await expect(clientsPage.row(updated)).toBeVisible();
    await expect(clientsPage.row(original)).toHaveCount(0);
    await expect(clientsPage.row(updated).getByRole("cell", { name: "PAGAR (Red Link)" })).toBeVisible();
  });

  test("CUIT inválido y medio inválido se informan y no frenan la fila buena", async ({ page, clientsPage }) => {
    const good = uniqueClientName("Buena import");
    const badCuitName = uniqueClientName("Cuit malo");
    const badPayName = uniqueClientName("Medio malo");
    const file = await writeImportWorkbook([
      [...IMPORT_HEADERS],
      [good, uniqueCuit(), "BANELCO", ""],
      [badCuitName, "20123456787", "QR", ""],
      [badPayName, uniqueCuit(), "EFECTIVO", ""],
    ]);

    await clientsPage.goto();
    await clientsPage.importExcel(file);
    await expect(page.getByText(/Importadas: 1 .* Rechazadas: 2/)).toBeVisible();
    await expect(page.getByText(/Fila 3:/)).toBeVisible();
    await expect(page.getByText(/Fila 4:/)).toBeVisible();
    await clientsPage.expectListReady();
    await expect(clientsPage.row(good)).toBeVisible();
    await expect(clientsPage.row(badCuitName)).toHaveCount(0);
    await expect(clientsPage.row(badPayName)).toHaveCount(0);
  });

  test("importa el email cuando viene la columna EMAIL", async ({ clientsPage }) => {
    const name = uniqueClientName("Email import");
    const file = await writeImportWorkbook([
      [...IMPORT_HEADERS_WITH_EMAIL],
      [name, uniqueCuit(), "QR", "", "Import@Ficticio.TEST"],
    ]);

    await clientsPage.goto();
    await clientsPage.importExcel(file);
    await expect(clientsPage.row(name)).toBeVisible();
    await expect(clientsPage.row(name).getByRole("cell", { name: "import@ficticio.test" })).toBeVisible();
  });

  test("la columna CLAVE se ignora y no aparece en pantalla", async ({ page, clientsPage }) => {
    const name = uniqueClientName("Clave ignorada");
    const fakeClave = "NO-DEBE-VERSE";
    const file = await writeImportWorkbook([
      [...IMPORT_HEADERS_WITH_CLAVE],
      [name, uniqueCuit(), fakeClave, "QR", ""],
    ]);

    await clientsPage.goto();
    await clientsPage.importExcel(file);
    await expect(clientsPage.row(name)).toBeVisible();
    await expect(page.getByText(fakeClave)).toHaveCount(0);
  });

  test("un archivo que no es la plantilla muestra error y no importa", async ({ page, clientsPage }) => {
    const name = uniqueClientName("No importar");
    const file = await writeImportWorkbook([
      ["nombre", "apellido", "cuit", "clave", "email", "telefono"],
      [name, "Ficticio", uniqueCuit(), "", "x@ficticio.test", "11 1234-5678"],
    ]);

    await clientsPage.goto();
    await clientsPage.importExcel(file);
    await expect(page.getByRole("alert")).toContainText("Los encabezados no coinciden");
    await expect(clientsPage.row(name)).toHaveCount(0);
  });
});

test.describe("aislamiento de importación entre estudios", () => {
  test("la contadora de Norte no ve el cliente importado en Demo", async ({
    page,
    loginPage,
    welcomePage,
    clientsPage,
  }) => {
    const name = uniqueClientName("Solo Demo");
    const file = await writeImportWorkbook([
      [...IMPORT_HEADERS],
      [name, uniqueCuit(), "QR", ""],
    ]);

    await loginPage.goto();
    await loginPage.login(USERS.accountant.email, e2ePassword());
    await welcomePage.expectLoaded();
    await clientsPage.goto();
    await clientsPage.importExcel(file);
    await expect(clientsPage.row(name)).toBeVisible();

    await page.getByRole("button", { name: "Cerrar sesión" }).click();
    await loginPage.expectLoaded();
    await loginPage.login(USERS.otherOrgAccountant.email, e2ePassword());
    await welcomePage.expectLoaded();
    await clientsPage.goto();
    await expect(clientsPage.row(OTHER_ORG_CLIENT_NAME)).toBeVisible();
    await expect(page.getByText(name)).toHaveCount(0);
    await expect(page.getByText(DEMO_ACTIVE_CLIENTS[0].name)).toHaveCount(0);
  });
});
