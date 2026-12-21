import { expect, type Locator, type Page } from "@playwright/test";

export class MembersPage {
  readonly nameInput: Locator;
  readonly emailInput: Locator;
  readonly roleSelect: Locator;
  readonly createButton: Locator;
  readonly inviteUrlInput: Locator;

  constructor(private readonly page: Page) {
    this.nameInput = page.getByLabel("Nombre");
    this.emailInput = page.getByLabel("Email");
    this.roleSelect = page.getByLabel("Rol");
    this.createButton = page.getByRole("button", { name: "Crear invitación" });
    this.inviteUrlInput = page.getByLabel("Enlace de invitación");
  }

  async goto() {
    await this.page.goto("/miembros");
    await this.expectLoaded();
  }

  async expectLoaded() {
    await expect(this.page.getByRole("heading", { level: 1, name: "Miembros" })).toBeVisible();
    await expect(this.createButton).toBeVisible();
  }

  async invite(values: { name: string; email: string; roleLabel: string }) {
    await this.nameInput.fill(values.name);
    await this.emailInput.fill(values.email);
    await this.roleSelect.selectOption({ label: values.roleLabel });
    await this.createButton.click();
    await expect(this.inviteUrlInput).toBeVisible();
  }

  async inviteUrl() {
    return this.inviteUrlInput.inputValue();
  }
}
