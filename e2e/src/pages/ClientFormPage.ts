import { expect, type Locator, type Page } from "@playwright/test";
import type { ClientFormField } from "../data/clients";

export type ClientFormValues = {
  name?: string;
  cuit?: string;
  phone?: string;
  email?: string;
  /** Texto visible de la opción, por ejemplo "PAGAR (Red Link)". */
  paymentLabel?: string;
};

export class ClientFormPage {
  readonly nameInput: Locator;
  readonly cuitInput: Locator;
  readonly phoneInput: Locator;
  readonly emailInput: Locator;
  readonly paymentGroup: Locator;
  readonly saveButton: Locator;
  readonly toggleActiveButton: Locator;
  readonly errorAlert: Locator;
  readonly notice: Locator;

  constructor(private readonly page: Page) {
    this.nameInput = page.getByLabel("Nombre o razón social");
    this.cuitInput = page.getByLabel("CUIT", { exact: true });
    this.phoneInput = page.getByLabel("Celular (opcional)");
    this.emailInput = page.getByLabel("Email (opcional)");
    this.paymentGroup = page.getByRole("group", { name: "Medio de pago preferido" });
    this.saveButton = page.getByRole("button", { name: /Crear cliente|Guardar cambios/ });
    this.toggleActiveButton = page.getByRole("button", { name: /Desactivar cliente|Reactivar cliente/ });
    this.errorAlert = page.getByRole("alert");
    this.notice = page.getByRole("status");
  }

  async gotoNew() {
    await this.page.goto("/clientes/nuevo");
    await this.expectLoaded("Nuevo cliente");
  }

  async gotoEdit(id: string) {
    await this.page.goto(`/clientes/editar?id=${encodeURIComponent(id)}`);
  }

  async expectLoaded(title: "Nuevo cliente" | "Editar cliente") {
    await expect(this.page.getByRole("heading", { level: 1, name: title })).toBeVisible();
    await expect(this.saveButton).toBeEnabled();
  }

  paymentOption(label: string): Locator {
    return this.paymentGroup.getByRole("radio", { name: label });
  }

  /** Completa solo los campos indicados (reemplazando lo que hubiera). */
  async fill(values: ClientFormValues) {
    if (values.name !== undefined) await this.nameInput.fill(values.name);
    if (values.cuit !== undefined) await this.cuitInput.fill(values.cuit);
    if (values.phone !== undefined) await this.phoneInput.fill(values.phone);
    if (values.email !== undefined) await this.emailInput.fill(values.email);
    if (values.paymentLabel !== undefined) await this.paymentOption(values.paymentLabel).check();
  }

  async save() {
    await this.saveButton.click();
  }

  /** El mensaje de error de un campo está asociado al input por aria-describedby. */
  async expectFieldError(field: ClientFormField, message: string) {
    const target = {
      name: this.nameInput,
      cuit: this.cuitInput,
      phone: this.phoneInput,
      email: this.emailInput,
      paymentMethod: this.paymentGroup,
    }[field];
    await expect(target).toHaveAttribute("aria-invalid", "true");
    await expect(target).toHaveAccessibleDescription(new RegExp(escapeRegExp(message)));
  }
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
