# Arquitectura inicial

## Principios
- Monolito modular al comienzo; evitar microservicios prematuros.
- Frontend, API y worker de navegador separados por responsabilidad.
- Automatización determinística; IA como asistente de desarrollo/diagnóstico.
- Datos de cada estudio aislados por `organization_id`.
- Ningún secreto fiscal en base de datos, logs o Git.
- Si más adelante hay acceso a ARCA, la candidata es sesión asistida (D-029): el login lo hace una persona en el portal; el worker no recibe claves.

## Componentes

| Módulo | Responsabilidad | Límite importante |
|---|---|---|
| `apps/web` | Panel Astro/React | Sin credenciales ni automatización directa |
| `apps/api` | Auth interna, permisos y clientes | Sin sesiones largas de navegador |
| `workers/arca` | Playwright aislado (futuro) | Un contexto por contribuyente. Login humano en ARCA; sin claves en el worker |
| `packages/database` | Prisma, migraciones, acceso a DB | Todo con tenant |
| `packages/business-rules` | Validación de CUIT, celular, email, medios de pago, período del mes, datos de cliente y filas del Excel | Sin I/O; la usan API y web |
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
- Tests: Vitest (unit/API) + Playwright (E2E en `e2e/`, puertos 3101/4421, base `vep_manager_e2e`)
- Tooling: pnpm workspaces, Docker Compose

- Validación de entrada: Zod en endpoints
- Auth: sesiones en servidor (`@fastify/cookie`), `@fastify/rate-limit` en login

Pendiente cuando haga falta: BullMQ/Redis, worker Playwright.

## Web — pantallas actuales

| Ruta | Qué hace |
|---|---|
| `/` | Redirige a `/bienvenida` |
| `/login` | Formulario de ingreso; si ya hay sesión va a `/bienvenida` |
| `/bienvenida` | Consulta `/api/auth/me`; sin sesión redirige a `/login`. Si había una sesión que ya no sirve, a `/login?motivo=sesion` |
| `/clientes` | Listado con filtro Activos / Inactivos / Todos, e importación de Excel `.xlsx` |
| `/lotes` | Lote simulado del mes: confirmación del OK y marca manual de envío. No genera ni manda mensajes |
| `/auditoria` | Últimas acciones del estudio: login, clientes, invitaciones y lote |
| `/clientes/nuevo` | Alta de cliente |
| `/clientes/editar?id=` | Edición, desactivar y reactivar |
| `/miembros` | Solo `ORG_ADMIN`: equipo, invitaciones y alta por enlace |
| `/invitar?token=` | Aceptar invitación y crear o confirmar la contraseña del panel |

Las páginas no contienen datos: todo dato sale de la API, que es la que aplica sesión, tenant y rol. En desarrollo, `/api/*` se reenvía a la API (proxy de Vite en `astro.config.mjs`); al desplegar hará falta un reverse proxy equivalente en el mismo dominio.

## API — endpoints actuales

| Método | Ruta | Acceso |
|---|---|---|
| GET | `/health` | Público |
| POST | `/auth/login` | Público (con límite de intentos) |
| POST | `/auth/logout` | Público (idempotente) |
| GET | `/auth/me` | Sesión válida |
| GET | `/organization/members` | `ORG_ADMIN` del estudio de la sesión |
| GET | `/organization/invitations` | `ORG_ADMIN`; invitaciones pendientes o vencidas |
| POST | `/organization/invitations` | `ORG_ADMIN`; devuelve el token una sola vez |
| POST | `/organization/invitations/:id/revoke` | `ORG_ADMIN`; 404 si es de otro estudio |
| GET | `/auth/invitations/:token` | Público; datos mínimos para aceptar |
| POST | `/auth/invitations/accept` | Público (con límite de intentos) |
| GET | `/clients` | Sesión válida; solo clientes del estudio |
| GET | `/clients/:id` | Sesión válida; 404 si no existe o es de otro estudio |
| POST | `/clients` | Sesión válida |
| POST | `/clients/import` | Sesión válida; `.xlsx` del estudio de la sesión. Ignora `CLAVE` |
| GET | `/batches/simulated` | Sesión válida; lote simulado del mes con clientes activos del estudio |
| POST | `/batches/simulated/confirm` | Sesión válida; registra el OK del lote del mes. No genera ni conecta ARCA |
| POST | `/batches/simulated/items/:clientId/sent` | Sesión válida; marca envío a mano. 404 si el cliente no es del estudio |
| GET | `/audit` | Sesión válida; últimas acciones del estudio. Sin secretos ni CUIT completo |
| PATCH | `/clients/:id` | Sesión válida; 404 si es de otro estudio |

## No hacer
- No ejecutar sesiones largas de navegador dentro de una petición HTTP.
- No compartir browser context entre contribuyentes.
- No reintentar generación si el resultado anterior es incierto.
- No mezclar reglas tributarias con selectores Playwright.
- No almacenar claves fiscales.
