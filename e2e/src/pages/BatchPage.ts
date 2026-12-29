import { expect, type Locator, type Page } from "@playwright/test";

export class BatchPage {
  readonly heading: Locator;
  readonly table: Locator;
  readonly emptyMessage: Locator;
  readonly loadingMessage: Locator;
  readonly simulationNotice: Locator;
  readonly confirmButton: Locator;
  readonly confirmedNotice: Locator;
  markSentButton(name: string): Locator {
    return this.row(name).getByRole("button", { name: "Marcar enviado" });
  }

  constructor(private readonly page: Page) {
    this.heading = page.getByRole("heading", { level: 1, name: "Lote del mes" });
    this.table = page.getByRole("table", { name: "Lote simulado del mes" });
    this.emptyMessage = page.getByText(/Todavía no hay clientes activos para el lote/);
    this.loadingMessage = page.getByText("Cargando lote…");
    this.simulationNotice = page.getByRole("status").filter({ hasText: "Simulación: no se conecta a ARCA" });
    this.confirmButton = page.getByRole("button", { name: "Confirmar lote" });
    this.confirmedNotice = page.getByText(/Lote confirmado por /);
  }

  async goto() {
    await this.page.goto("/lotes");
    await this.expectLoaded();
  }

  async expectLoaded() {
    await expect(this.page).toHaveURL(/\/lotes/);
    await expect(this.heading).toBeVisible();
    await this.expectReady();
  }

  async expectReady() {
    await expect(this.loadingMessage).toHaveCount(0);
    await expect(this.table.or(this.emptyMessage).or(this.page.getByRole("alert"))).toBeVisible();
  }

  row(name: string): Locator {
    return this.table.getByRole("row").filter({ has: this.page.getByRole("cell", { name, exact: true }) });
  }
}
