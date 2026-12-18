# Arquitectura inicial (propuesta)

## Principios
- Monolito modular al comienzo; evitar microservicios prematuros.
- Frontend, API y worker de navegador separados por responsabilidad.
- Automatización determinística; IA como asistente de desarrollo/diagnóstico.
- Datos de cada estudio aislados por organization_id.
- Ningún secreto fiscal en base de datos, logs o Git.

## Componentes objetivo
- `apps/web`: Astro + React, panel.
- `apps/api`: Fastify + TypeScript, autenticación interna, permisos y endpoints.
- `workers/arca`: Playwright, procesos asíncronos y aislados.
- `packages/database`: PostgreSQL + Prisma.
- `packages/business-rules`: reglas funcionales testeables.
- `packages/shared`: tipos y contratos compartidos.

## Flujo conceptual
Usuario → Web → API (autorización/permisos) → job → worker → servicio autorizado → verificación → base de datos/auditoría → dashboard.

## No hacer
- No ejecutar sesiones largas de navegador dentro de una petición HTTP.
- No compartir browser context entre contribuyentes.
- No reintentar generación si el resultado anterior es incierto.
- No mezclar reglas tributarias con selectores Playwright.
