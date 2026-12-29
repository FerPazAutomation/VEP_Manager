# Sesión asistida a ARCA — diseño pendiente de aprobación

Este documento describe la candidata de acceso elegida el 2026-12-28. **No aprueba automatizar ARCA.** D-006 sigue bloqueante hasta validación escrita de autorización, términos del portal y de esta sesión.

## Qué se pidió y qué no se hace

El 2026-12-28 Fernando indicó que hay claves de clientes, autorización de clientes y de la contadora, y un visto bueno legal. Eso **no** cambia estas reglas:

- VEP Manager no pide, no recibe, no guarda, no cifra y no rellena claves fiscales.
- El Excel sigue ignorando la columna `CLAVE` (D-010, D-027).
- No hay columna ni tabla de claves (D-010).
- No se automatiza el login con clave guardada, ni siquiera “solo en memoria” o “borrar después del lote”. Esa variante ya se evaluó y se rechazó (D-006).
- No se elude CAPTCHA, MFA ni ningún desafío de autenticación.

La consulta legal, si existe, tiene que quedar registrada fuera de este repo (sin secretos) antes de desbloquear D-006. Un mensaje de chat no alcanza como evidencia.

## Candidata: sesión asistida (D-029)

Una persona autorizada del estudio abre el portal de ARCA en un navegador aislado **por contribuyente**. Ella escribe el CUIT y la clave **directamente en ARCA**. VEP Manager no ve esos campos.

Cuando el portal ya muestra la sesión iniciada, y solo entonces, un worker podría continuar el flujo documentado de CCMA (cálculo de deuda → volante → período del mes → generar QR o VEP). Si aparece CAPTCHA, MFA, vencimiento de clave, error genérico o un resultado que no se puede verificar, el worker se detiene y marca el caso para revisión humana. No reintenta a ciegas.

Un contexto de navegador no se comparte entre contribuyentes. Al terminar o abortar, se cierra esa sesión.

## Flujo futuro, todavía no implementado

1. La contadora confirma el lote del mes (cliente + medio de pago). En el panel simulado eso ya queda registrado (VEP-012); todavía no genera nada.
2. Por cada cliente, el panel pide intervención humana para iniciar sesión en ARCA. El estado del trabajo sería `WAITING_AUTHENTICATION`.
3. Tras el login hecho por la persona, el worker podría navegar CCMA. Eso es Etapa 3 y 4; hoy no hay código.
4. Si la generación queda incierta: `UNKNOWN` / `REQUIRES_REVIEW`.
5. El envío por WhatsApp o email sigue después de generar, y el canal automático todavía no tiene términos validados (D-009). Hasta entonces se puede marcar `ENVIADO` a mano (VEP-013).

## Qué falta para desbloquear D-006

1. Evidencia escrita de autorización de clientes y de la contadora, y de la consulta legal. Sin claves, CUIT reales ni capturas con datos personales en Git.
2. Validación de términos de uso de ARCA para una sesión asistida y para cualquier automatización posterior al login.
3. Aprobación explícita de esta sesión asistida. Hoy es candidata, no un diseño aprobado.
4. Confirmar en el portal real, con un caso autorizado y datos sanitizados, dónde termina el login y dónde empieza CCMA. No inventar selectores ni pantallas.

Hasta entonces el panel sigue en Etapa 2: datos ficticios, sin conectar ARCA y sin enviar mensajes.

## Demo posible hoy

Se puede mostrar a la contadora el panel con datos ficticios: clientes, importación, lote simulado con confirmación y marca manual de envío, y actividad. No se puede demostrar generación real de VEP/QR ni envío automático.

## Qué no va en este diseño

- Guardar claves en base, vault, `.env`, Excel importado, logs o tickets.
- Pedir la clave en un formulario de VEP Manager para “pasarla” a ARCA.
- Reusar cookies o sesiones de un cliente en otro.
- Usar credenciales reales en tests o CI.
