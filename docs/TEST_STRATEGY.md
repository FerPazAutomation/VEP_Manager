# Estrategia de pruebas inicial

## Antes de conectar ARCA
- Unit tests de reglas de pago y validaciones (`packages/business-rules`).
- API tests de permisos y separación de organizaciones (`pnpm test`).
- E2E del panel con datos ficticios (`pnpm test:e2e`): Playwright levanta API y web propias contra `vep_manager_e2e`. Convenciones en `ai/skills/e2e-playwright.md`. Los traces de fallo quedan en la máquina: pueden incluir cookies de sesión de prueba.
- Tests de auditoría y manejo de errores.

## Para automatización autorizada
- Pruebas controladas de navegación y consulta.
- Selectores robustos y esperas explícitas.
- Evidencia sanitizada.
- Prueba de timeout, desconexión y sesión expirada.
- Verificación de que CAPTCHA/MFA detienen el proceso para intervención humana.
- Verificación de que una generación incierta no se reintenta automáticamente.

## Criterio de aceptación de un flujo
- Precondiciones documentadas.
- Resultado esperado definido por la contadora.
- Resultado observado verificable.
- Errores clasificados.
- Sin secretos en logs/evidencia.
- Test de regresión reproducible.
