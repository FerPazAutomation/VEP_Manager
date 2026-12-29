# Seguridad — requisitos iniciales

- La clave fiscal es personal e intransferible. No almacenar contraseñas fiscales como diseño del producto.
- La delegación formal de servicios ARCA se investigó como camino posible. El 2026-12-21 la contadora la rechazó para su estudio: no quiere clientes vinculados a su CUIT (D-025). Eso no habilita guardar claves.
- Afippi, según la prueba de la contadora el 2026-12-22, pide y guarda la clave fiscal del cliente para sincronizar en solo lectura (D-021). Ese modelo no se adopta en VEP Manager.
- Cualquier acceso futuro (incluida una sesión asistida) requiere validar autorización y términos antes de automatizar. D-006 sigue bloqueante.
- Sesión asistida (D-029, candidata): la persona escribe la clave en ARCA. VEP Manager no pide la clave en su propio formulario, no la reenvía al worker y no la persiste. Un aviso de autorización o de consulta legal en el chat no alcanza para guardar claves ni para automatizar el login.
- No eludir CAPTCHA, MFA ni desafíos de autenticación.
- Pausar para intervención humana cuando se requiera.
- No usar credenciales reales en CI ni en ambientes de desarrollo.
- No guardar CUIT completo, secretos, cookies o tokens en logs.
- Proteger datos con mínimo privilegio, cifrado y retención limitada.
- Separar sesiones y contextos por contribuyente.
- Ante resultado incierto de generación: `UNKNOWN` / `REQUIRES_REVIEW`, nunca retry ciego.
- Validar términos de uso, privacidad y obligaciones legales antes de producción.

## Auth interna del SaaS (Etapa 2, D-016)

- Contraseñas del SaaS: hash scrypt (parámetros OWASP) con sal por usuario. Nunca en claro ni en logs.
- Sesión: token aleatorio de 256 bits en cookie `vep_session` (`HttpOnly`, `SameSite=Lax`, `Secure` fuera de `APP_ENV=local` y `APP_ENV=e2e`). En la base solo se guarda su SHA-256. Logout revoca en la base.
- Vencimiento: se cierra tras **2 h sin actividad** (trámite largo, etc.) y, aun con actividad continua, a las **8 h** como máximo. La actividad se registra con una precisión de 1 minuto.
- Cada login emite un token nuevo y revoca el anterior del mismo navegador.
- Desactivar un usuario o quitarle la membresía corta sus sesiones en la siguiente petición.
- Si la petición trae una cookie de sesión que ya no sirve, la API responde 401 con `sessionEnded` y borra la cookie. El panel muestra el aviso de sesión terminada. Sin cookie, el login no muestra ese aviso.
- Login con error genérico (`INVALID_CREDENTIALS`) y tiempo similar exista o no el email.
- Límite de 5 intentos de login por IP cada 15 minutos.
- CSRF: `SameSite=Lax` más rechazo de `POST` con `Origin` distinto de `WEB_ORIGIN` o `Sec-Fetch-Site: cross-site`.
- El tenant de cada petición sale de la sesión; las rutas no aceptan `organizationId` del navegador.
- Respuestas de la API con `Cache-Control: no-store`. Errores 500 sin detalles internos.

Pendiente antes de producción: configurar `trustProxy` según la infraestructura (si no, el límite por IP ve la IP del proxy), límite por cuenta además de por IP, recuperación de contraseña y MFA del SaaS.

## Clientes (D-017)

- Toda consulta de clientes filtra por `organizationId` de la sesión. Un id de otro estudio responde **404**, no 403.
- El listado y el lote simulado envían el CUIT enmascarado. El CUIT completo solo viaja en el detalle, para editar.
- El lote simulado no persiste solicitudes ni habla con ARCA. Tampoco pide claves fiscales.
- Confirmar el lote guarda estudio, período, quién y cuándo. Un estudio no confirma ni lee el OK de otro.
- Marcar enviado guarda el seguimiento del estudio. El lote informa el canal (celular, email, ambos o ninguno) sin devolver el celular ni el email. Un estudio no marca clientes de otro.
- La auditoría guarda acción, resumen y actor. No guarda contraseñas, tokens de sesión o invitación, ni CUIT completo. Un estudio no lee la auditoría de otro.
- No se acepta `organizationId` en body ni query.
- Datos de clientes: ficticios en tests y seed. No se loguea el CUIT completo. El email de contacto es dato personal: no se usa en logs de más.
- Importación Excel: la columna `CLAVE`, si viene, no se lee como dato de negocio, no se persiste, no se loguea y no vuelve en la respuesta. El archivo no se guarda en disco del servidor.

## E2E

- Playwright usa la base `vep_manager_e2e` y puertos propios. La contraseña de la corrida vive solo en memoria.
- `e2e/playwright/.auth/` guarda cookies de sesión de prueba: está en `.gitignore`.
- `LOGIN_RATE_LIMIT_MAX` solo se respeta si `APP_ENV` es `e2e` o `test`. En producción y en local queda el tope de 5 / 15 min.
- Los traces y reportes de Playwright pueden incluir cookies de sesión de prueba: quedan en la máquina y no se publican.

## Invitaciones (D-020)

- Solo `ORG_ADMIN` crea o revoca invitaciones del estudio de la sesión.
- El token es aleatorio de 256 bits; en la base solo queda su SHA-256. El enlace se muestra una vez.
- Una invitación vence a los 7 días, se usa una sola vez y se puede revocar.
- Aceptar abre sesión en el estudio que invitó. No se piden claves fiscales.
