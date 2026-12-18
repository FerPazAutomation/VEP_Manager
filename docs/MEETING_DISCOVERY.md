# Reunión de descubrimiento con la contadora

## Objetivo

Registrar el proceso manual real, sin asumir cómo funciona. No pedir ni copiar contraseñas fiscales en este documento.

## Antes de empezar

- Pedir que muestre un caso de prueba o un caso autorizado y que oculte datos sensibles.
- Confirmar qué autorización permite operar el servicio y si existe delegación formal.
- Aclarar que no se grabarán secretos ni se guardarán claves en el repositorio.
- Registrar nombres exactos de botones/opciones, pero sanitizar CUIT, importes y datos personales.

## Ya confirmado (no preguntar de nuevo)

- **Pago Link = pagar con Red Link** (D-004, 2026-12-18). En la reunión solo anotar cómo aparece escrito en pantalla si hace falta para selectores/evidencia; no reabrir el significado.

## Recorrido a observar

1. ¿Desde qué servicio/pantalla comienza?
2. ¿Cómo selecciona el contribuyente?
3. ¿Cómo accede a CCMA? ¿Con qué mecanismo autorizado?
4. ¿Qué consulta primero y qué período revisa?
5. ¿Cómo determina si hay deuda/obligaciones?
6. ¿Qué hace si no hay obligaciones?
7. ¿Qué conceptos, períodos y vencimientos considera?
8. ¿En qué momento decide generar QR o VEP?
9. ¿Qué opciones exactas aparecen para QR?
10. ¿Qué opciones exactas aparecen para VEP? (incluye Red Link / Pago Link ya confirmado)
11. ¿Qué confirma que el QR/VEP se generó correctamente?
12. ¿Dónde obtiene o descarga el comprobante/instrumento?
13. ¿Qué errores o casos especiales aparecen?
14. ¿Qué hace si el portal tarda, se desconecta o no confirma?
15. ¿Cómo registra hoy que un cliente quedó procesado?
16. ¿El primer día hábil procesa a todos o solo a quienes tienen obligaciones?
17. ¿La generación debe requerir aprobación humana?
18. ¿Qué clientes deben excluirse o pausarse?
19. ¿Qué volumen aproximado procesa por mes y cuánto tarda?

## Tabla para documentar cada paso

| Nº  | Pantalla/servicio | Acción | Dato de entrada | Decisión/regla | Resultado esperado | Error/alternativa |
| --- | ----------------- | ------ | --------------- | -------------- | ------------------ | ----------------- |
|     |                   |        |                 |                |                    |                   |
|     |                   |        |                 |                |                    |                   |

## Evidencia segura

- Usar datos ficticios o capturas previamente anonimizadas.
- No incluir contraseñas, códigos MFA, cookies, tokens ni CUIT completo.
- No subir capturas reales al repo.
- Anotar fecha y versión/fecha de observación del portal.

## Decisiones que deben quedar explícitas

- Regla consulta/generación.
- Preferencia QR/VEP y red exacta (Red Link ya confirmado para Pago Link).
- Aprobación automática, manual o híbrida.
- Mecanismo autorizado de acceso.
- Tratamiento de casos inciertos y duplicados.
