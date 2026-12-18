# VEP Manager — starter

Repositorio inicial de trabajo para el MVP de VEP Manager.

## Estado
Este starter contiene documentación, decisiones iniciales y una estructura mínima. **Todavía no automatiza ARCA/CCMA ni genera VEP/QR.** No ingresar credenciales reales.

## Objetivo de la primera etapa
1. Documentar el flujo manual observado con la contadora.
2. Convertirlo en reglas, criterios de aceptación y casos de prueba.
3. Preparar la aplicación local y sus módulos.
4. Validar primero navegación/consulta supervisada, siempre con autorización formal.

## Requisitos sugeridos
- Node.js LTS
- pnpm
- Git
- Docker Desktop
- Cursor o Claude Code

## Próximo paso
Abrir el repositorio en Cursor/Claude Code y pedirle que lea `AGENTS.md` y `docs/MEETING_DISCOVERY.md`. No pedirle que implemente el login de ARCA ni que almacene claves fiscales.

## Seguridad
- No subir contraseñas, cookies, tokens, CUIT completos ni capturas con datos personales.
- No guardar secretos en Git.
- No automatizar ni eludir CAPTCHA, MFA u otros controles.
- Ante dudas de autorización, detenerse y validar con la contadora y asesoramiento profesional.
