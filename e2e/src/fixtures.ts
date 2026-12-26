import { test as base } from "@playwright/test";
import { AuditPage } from "./pages/AuditPage";
import { BatchPage } from "./pages/BatchPage";
import { ClientFormPage } from "./pages/ClientFormPage";
import { ClientsPage } from "./pages/ClientsPage";
import { LoginPage } from "./pages/LoginPage";
import { MembersPage } from "./pages/MembersPage";
import { WelcomePage } from "./pages/WelcomePage";

type Pages = {
  loginPage: LoginPage;
  welcomePage: WelcomePage;
  clientsPage: ClientsPage;
  clientFormPage: ClientFormPage;
  membersPage: MembersPage;
  batchPage: BatchPage;
  auditPage: AuditPage;
};

/** `test` con los Page Objects listos para usar: test("...", async ({ loginPage }) => ...) */
export const test = base.extend<Pages>({
  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  welcomePage: async ({ page }, use) => use(new WelcomePage(page)),
  clientsPage: async ({ page }, use) => use(new ClientsPage(page)),
  clientFormPage: async ({ page }, use) => use(new ClientFormPage(page)),
  membersPage: async ({ page }, use) => use(new MembersPage(page)),
  batchPage: async ({ page }, use) => use(new BatchPage(page)),
  auditPage: async ({ page }, use) => use(new AuditPage(page)),
});

export { expect } from "@playwright/test";
