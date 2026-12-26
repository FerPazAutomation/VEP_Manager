import { expect, test } from "../src/fixtures";
import { uniqueClientName, uniqueCuit, createClientViaApi } from "../src/helpers/clients";
import { storageStatePath } from "../src/helpers/session";

test.describe("actividad del estudio", () => {
  test.use({ storageState: storageStatePath("accountant") });

  test("un alta de cliente queda registrada sin CUIT completo", async ({ page, auditPage }) => {
    const name = uniqueClientName("Auditoría");
    const cuit = uniqueCuit();
    await createClientViaApi(page, { name, cuit, preferredPaymentMethod: "QR" });

    await auditPage.goto();
    await expect(auditPage.table.getByRole("cell", { name: `Alta de cliente ${name}` })).toBeVisible();
    await expect(page.getByText(cuit.replace(/\D/g, ""), { exact: true })).toHaveCount(0);
    await expect(page.getByText(cuit, { exact: true })).toHaveCount(0);
  });
});
