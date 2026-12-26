import { expect, type Locator, type Page } from "@playwright/test";

export class AuditPage {
  readonly heading: Locator;
  readonly table: Locator;
  readonly emptyMessage: Locator;
  readonly loadingMessage: Locator;

  constructor(private readonly page: Page) {
    this.heading = page.getByRole("heading", { level: 1, name: "Actividad" });
    this.table = page.getByRole("table", { name: "Actividad del estudio" });
    this.emptyMessage = page.getByText("Todavía no hay acciones registradas en este estudio.");
    this.loadingMessage = page.getByText("Cargando actividad…");
  }

  async goto() {
    await this.page.goto("/auditoria");
    await this.expectLoaded();
  }

  async expectLoaded() {
    await expect(this.page).toHaveURL(/\/auditoria/);
    await expect(this.heading).toBeVisible();
    await this.expectReady();
  }

  async expectReady() {
    await expect(this.loadingMessage).toHaveCount(0);
    await expect(this.table.or(this.emptyMessage).or(this.page.getByRole("alert"))).toBeVisible();
  }
}
