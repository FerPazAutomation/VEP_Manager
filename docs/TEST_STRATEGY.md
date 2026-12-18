# Estrategia de pruebas inicial

## Antes de conectar ARCA
- Unit tests de reglas de pago y validaciones.
- API tests de permisos y separación de organizaciones.
- E2E del panel con datos ficticios.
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
