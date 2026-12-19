# Seguridad — requisitos iniciales

- La clave fiscal es personal e intransferible. No almacenar contraseñas fiscales como diseño del producto.
- Investigar delegación formal de servicios ARCA y alcance de permisos necesarios.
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
- Sesión: token aleatorio de 256 bits en cookie `vep_session` (`HttpOnly`, `SameSite=Lax`, `Secure` fuera de `APP_ENV=local`). En la base solo se guarda su SHA-256. Logout revoca en la base.
- Vencimiento: se cierra tras **2 h sin actividad** (trámite largo, etc.) y, aun con actividad continua, a las **8 h** como máximo. La actividad se registra con una precisión de 1 minuto.
- Cada login emite un token nuevo y revoca el anterior del mismo navegador.
- Desactivar un usuario o quitarle la membresía corta sus sesiones en la siguiente petición.
- Login con error genérico (`INVALID_CREDENTIALS`) y tiempo similar exista o no el email.
- Límite de 5 intentos de login por IP cada 15 minutos.
- CSRF: `SameSite=Lax` más rechazo de `POST` con `Origin` distinto de `WEB_ORIGIN` o `Sec-Fetch-Site: cross-site`.
- El tenant de cada petición sale de la sesión; las rutas no aceptan `organizationId` del navegador.
- Respuestas de la API con `Cache-Control: no-store`. Errores 500 sin detalles internos.

Pendiente antes de producción: configurar `trustProxy` según la infraestructura (si no, el límite por IP ve la IP del proxy), límite por cuenta además de por IP, recuperación de contraseña y MFA del SaaS.
