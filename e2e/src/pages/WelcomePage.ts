import { expect, type Locator, type Page } from "@playwright/test";

export class WelcomePage {
  readonly greeting: Locator;
  readonly logoutButton: Locator;
  readonly availableSection: Locator;
  readonly clientsLink: Locator;
  readonly upcomingSection: Locator;
  readonly upcomingTitles: Locator;

  constructor(private readonly page: Page) {
    this.greeting = page.getByRole("heading", { level: 1 });
    this.logoutButton = page.getByRole("button", { name: "Cerrar sesión" });
    this.availableSection = page.getByRole("region", { name: "Disponible" });
    this.clientsLink = this.availableSection.getByRole("link", { name: "Ir a clientes" });
    this.upcomingSection = page.getByRole("region", { name: "Lo que viene en el panel" });
    this.upcomingTitles = this.upcomingSection.getByRole("heading", { level: 3 });
  }

  async goto() {
    await this.page.goto("/bienvenida");
    await this.expectLoaded();
  }

  async expectLoaded() {
    await expect(this.page).toHaveURL(/\/bienvenida/);
    await expect(this.logoutButton).toBeVisible();
  }

  text(value: string): Locator {
    return this.page.getByText(value, { exact: true });
  }

  async logout() {
    await this.logoutButton.click();
  }
}
