import { expect, type Locator, type Page } from "@playwright/test";

export type StatusFilter = "Activos" | "Inactivos" | "Todos";

export class ClientsPage {
  readonly heading: Locator;
  readonly newClientLink: Locator;
  readonly table: Locator;
  readonly notice: Locator;
  readonly emptyMessage: Locator;
  readonly loadingMessage: Locator;
  readonly importFile: Locator;
  readonly importButton: Locator;
  readonly importSummary: Locator;
  readonly templateLink: Locator;

  constructor(private readonly page: Page) {
    this.heading = page.getByRole("heading", { level: 1, name: "Clientes" });
    this.newClientLink = page.getByRole("link", { name: "Nuevo cliente" });
    this.table = page.getByRole("table", { name: "Clientes" });
    this.notice = page.getByRole("status");
    this.emptyMessage = page.getByText(/No hay clientes|Todavía no hay clientes/);
    this.loadingMessage = page.getByText("Cargando clientes…");
    this.importFile = page.getByLabel("Archivo Excel (.xlsx)");
    this.importButton = page.getByRole("button", { name: "Importar clientes" });
    this.importSummary = page.getByRole("heading", { name: "Resultado de la importación" });
    this.templateLink = page.getByRole("link", { name: "Descargar plantilla de ejemplo" });
  }

  async goto() {
    await this.page.goto("/clientes");
    await this.expectLoaded();
  }

  async expectLoaded() {
    await expect(this.page).toHaveURL(/\/clientes(\?|$)/);
    await expect(this.heading).toBeVisible();
    await this.expectListReady();
  }

  /** Espera a que termine “Cargando clientes…” y haya tabla, vacío o error. */
  async expectListReady() {
    await expect(this.loadingMessage).toHaveCount(0);
    await expect(this.table.or(this.emptyMessage).or(this.page.getByRole("alert"))).toBeVisible();
  }

  async filterBy(filter: StatusFilter) {
    const button = this.page.getByRole("button", { name: filter, exact: true });
    await Promise.all([
      this.page.waitForResponse(
        (response) => response.url().includes("/api/clients") && response.request().method() === "GET",
      ),
      button.click(),
    ]);
    await expect(button).toHaveAttribute("aria-pressed", "true");
    await this.expectListReady();
  }

  /** Fila del cliente, buscada por nombre exacto en la primera celda. */
  row(name: string): Locator {
    return this.table.getByRole("row").filter({ has: this.page.getByRole("cell", { name, exact: true }) });
  }

  async openEdit(name: string) {
    await this.row(name).getByRole("link", { name: `Editar ${name}` }).click();
  }

  async importExcel(filePath: string) {
    await this.importFile.setInputFiles(filePath);
    await Promise.all([
      this.page.waitForResponse(
        (response) => response.url().includes("/api/clients/import") && response.request().method() === "POST",
      ),
      this.importButton.click(),
    ]);
  }
}
