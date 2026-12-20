import { test as setup } from "../src/fixtures";
import { e2ePassword } from "../src/env";
import { ROLES_WITH_SAVED_SESSION, USERS } from "../src/data/users";
import { storageStatePath } from "../src/helpers/session";

for (const key of ROLES_WITH_SAVED_SESSION) {
  setup(`guardar sesión de ${key}`, async ({ page, loginPage, welcomePage }) => {
    await loginPage.goto();
    await loginPage.login(USERS[key].email, e2ePassword());
    await welcomePage.expectLoaded();
    await page.context().storageState({ path: storageStatePath(key) });
  });
}
