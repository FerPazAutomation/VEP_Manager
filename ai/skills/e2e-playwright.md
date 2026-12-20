# Skill: e2e-playwright

Convenciones para los tests E2E del panel (`e2e/`).

## Ambiente
- Playwright levanta **su propia** API (3101) y web (4421) contra la base `vep_manager_e2e`.
  Nunca usa la base de desarrollo ni datos reales.
- El global setup crea usuarios ficticios con una contraseña aleatoria por corrida que vive
  solo en memoria (`process.env`). No se escribe en archivos.

## Estructura
```
e2e/
  playwright.config.ts
  global-setup.ts          # migra + siembra la base e2e
  src/pages/               # Page Objects (POM)
  src/data/                # datos para tests data-driven
  src/helpers/             # utilidades chicas y sin estado
  src/fixtures.ts          # test.extend: inyecta page objects
  tests/*.setup.ts         # login por rol → storageState
  tests/*.spec.ts          # escenarios
```

## Page Objects
- Un archivo por pantalla. Exponen **locators** y **acciones** del usuario (`login(email, pass)`).
- Sin asserts de negocio adentro; a lo sumo `expectLoaded()` para confirmar que la pantalla cargó.
- Selectores por accesibilidad: `getByRole`, `getByLabel`, `getByText`. `data-testid` solo si no hay alternativa.

## Tests
- Nombres en castellano que describan el comportamiento.
- Data-driven con arrays tipados + `for (const caso of casos) test(...)`.
- Esperas web-first: `await expect(locator).toBeVisible()`. Prohibido `waitForTimeout`.
- Cada test independiente: no depende del orden ni del estado que dejó otro.
- Sesiones por rol con `storageState` (proyecto `setup`) para no loguearse en cada test;
  los tests que prueban login/logout arrancan sin sesión.

## Evidencia
- `trace: 'retain-on-failure'`, `screenshot: 'only-on-failure'`.
- Carpetas de salida ignoradas por git (`e2e/test-results/`, `e2e/playwright-report/`, `e2e/playwright/.auth/`).
- Los traces pueden incluir cookies de sesión de prueba: no publicarlos ni adjuntarlos fuera del equipo.

## Depurar
- `pnpm test:e2e --ui` o `pnpm test:e2e --debug`.
- `pnpm --filter @vep/e2e exec playwright show-report`.
