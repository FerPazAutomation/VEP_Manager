import { expect, type Locator, type Page } from "@playwright/test";

export class LoginPage {
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly submitButton: Locator;
  readonly errorAlert: Locator;
  readonly sessionNotice: Locator;

  constructor(private readonly page: Page) {
    this.emailInput = page.getByLabel("Email");
    this.passwordInput = page.getByLabel("Contraseña");
    this.submitButton = page.getByRole("button", { name: "Ingresar" });
    this.errorAlert = page.getByRole("alert");
    this.sessionNotice = page.getByText("Tu sesión terminó o no está activa");
  }

  async goto() {
    await this.page.goto("/login");
    await this.expectLoaded();
  }

  async expectLoaded() {
    await expect(this.page).toHaveURL(/\/login/);
    await expect(this.page.getByRole("heading", { name: "Ingresar al panel" })).toBeVisible();
    // El botón se habilita cuando React hidrata; si escribimos antes, React resetea los campos.
    await expect(this.submitButton).toBeEnabled();
  }

  async login(email: string, password: string) {
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
    await this.submitButton.click();
  }
}
