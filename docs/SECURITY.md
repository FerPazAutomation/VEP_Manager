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
