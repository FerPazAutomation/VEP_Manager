# Arquitectura inicial

## Principios
- Monolito modular al comienzo; evitar microservicios prematuros.
- Frontend, API y worker de navegador separados por responsabilidad.
- Automatización determinística; IA como asistente de desarrollo/diagnóstico.
- Datos de cada estudio aislados por `organization_id`.
- Ningún secreto fiscal en base de datos, logs o Git.

## Componentes

| Módulo | Responsabilidad | Límite importante |
|---|---|---|
| `apps/web` | Panel Astro/React | Sin credenciales ni automatización directa |
| `apps/api` | Auth interna, permisos, clientes, lotes | Sin sesiones largas de navegador |
| `workers/arca` | Playwright aislado (futuro) | Un contexto por contribuyente |
| `packages/database` | Prisma, migraciones, acceso a DB | Todo con tenant |
| `packages/business-rules` | Reglas testeables (futuro) | No mezclar con selectores |
| `packages/shared` | Tipos y contratos | Evitar lógica duplicada |
| `ai/agents` | Roles de asistencia IA | La IA no opera ARCA sola |
| `ai/skills` | Procedimientos reutilizables | Determinismo > improvisación |
| `docs/` | Arquitectura, seguridad, decisiones | Registrar cambios |

## Flujo conceptual (objetivo)
Usuario → Web → API (autorización/permisos) → job → worker → servicio autorizado → verificación → base de datos/auditoría → dashboard.

## Stack actual (fundaciones)
- Web: Astro + React
- API: Fastify + TypeScript
- DB: PostgreSQL 16 + Prisma
- Tests: Vitest
- Tooling: pnpm workspaces, Docker Compose

- Validación de entrada: Zod en endpoints
- Auth: sesiones en servidor (`@fastify/cookie`), `@fastify/rate-limit` en login

Pendiente cuando haga falta: BullMQ/Redis, worker Playwright.

## API — endpoints actuales

| Método | Ruta | Acceso |
|---|---|---|
| GET | `/health` | Público |
| POST | `/auth/login` | Público (con límite de intentos) |
| POST | `/auth/logout` | Público (idempotente) |
| GET | `/auth/me` | Sesión válida |
| GET | `/organization/members` | `ORG_ADMIN` del estudio de la sesión |

## No hacer
- No ejecutar sesiones largas de navegador dentro de una petición HTTP.
- No compartir browser context entre contribuyentes.
- No reintentar generación si el resultado anterior es incierto.
- No mezclar reglas tributarias con selectores Playwright.
- No almacenar claves fiscales.
