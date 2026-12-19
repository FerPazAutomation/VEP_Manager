# VEP Manager

Repositorio de trabajo para el MVP de VEP Manager.

## Estado
Etapa 2 (panel sin ARCA) en curso: login interno del SaaS, estudios con roles (`ORG_ADMIN` / `ACCOUNTANT`) y pantalla de bienvenida, todo con datos ficticios.

**Todavía no** hay importación de clientes, automatización ARCA/CCMA ni generación de VEP/QR. No ingresar credenciales reales ni claves fiscales.

## Requisitos
- Node.js 22+
- pnpm
- Git
- Docker Desktop

## Arranque rápido (recomendado)

```powershell
pnpm install
pnpm start:local
```

Eso levanta Postgres, aplica migraciones, y arranca API + web.

- API: http://127.0.0.1:3001/health
- Web: http://localhost:4321/ (redirige a `/bienvenida`; sin sesión, a `/login`)
- Logs: `.vep-logs\api.log`, `api.err.log`, `web.log`, `web.err.log`

La web habla con la API a través de `/api/*` (proxy de Astro en desarrollo), así la cookie de sesión queda en el mismo origen.

Detener:

```powershell
pnpm stop:local
```

Actualizar dependencias + migraciones + tests:

```powershell
pnpm update:local
```

Scripts equivalentes: `scripts/Start-VEPManager.ps1`, `Stop-VEPManager.ps1`, `Update-VEPManager.ps1`.

## Comandos manuales

```powershell
Copy-Item .env.example .env   # solo la primera vez
pnpm db:up
pnpm db:check
pnpm db:migrate
pnpm test
pnpm dev:api
pnpm dev:web
```

Usuarios ficticios para desarrollo (solo con `APP_ENV=local`):

```powershell
pnpm db:seed:demo
```

Crea dos estudios ficticios con un admin y contadoras de prueba. Muestra contraseñas aleatorias **una sola vez**: volver a correrlo las rota y cierra sus sesiones.

`pnpm test` necesita Postgres levantado (`pnpm db:up`). Los tests de integración usan una base aparte, `vep_manager_test` (`DATABASE_URL_TEST`), y vacían sus tablas en cada corrida. No apuntes esa variable a una base con datos reales.

Postgres local usa el puerto **5434** (para no chocar con otros Postgres en 5432/5433). Ver `.env.example`.

## Estructura

| Ruta | Rol |
|---|---|
| `apps/web` | Panel Astro + React |
| `apps/api` | Fastify + healthcheck |
| `packages/database` | Prisma + migraciones |
| `packages/shared` | Tipos compartidos |
| `ai/agents` | Roles de asistencia IA |
| `ai/skills` | Procedimientos reutilizables |
| `docs/` | Arquitectura, seguridad, discovery, diseño |

## Seguridad
- No subir contraseñas, cookies, tokens, CUIT completos ni capturas con datos personales.
- No guardar secretos en Git.
- No importar ni almacenar claves fiscales.
- No automatizar ni eludir CAPTCHA, MFA u otros controles.
- Ante dudas de autorización, detenerse y validar con la contadora y asesoramiento profesional.
