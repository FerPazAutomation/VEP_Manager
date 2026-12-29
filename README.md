# VEP Manager

Repositorio de trabajo para el MVP de VEP Manager.

## Estado
Etapa 2 (panel sin ARCA) en curso: login interno, estudios con roles, bienvenida, ABM de clientes, invitaciones de miembros, importación de clientes desde Excel, lote simulado del mes y actividad del estudio. Todo con datos ficticios.

**Todavía no** hay automatización ARCA/CCMA ni generación de VEP/QR. No ingresar credenciales reales ni claves fiscales. Si un Excel trae la columna CLAVE, se ignora: no se guarda. La candidata de acceso futuro es sesión asistida: la persona inicia sesión en ARCA y el sistema no guarda la clave (`docs/ASSISTED_SESSION.md`). D-006 sigue bloqueante.

El trabajo del equipo se sigue en GitHub: [Issues](https://github.com/FerPazAutomation/VEP_Manager/issues) y el [tablero](https://github.com/users/FerPazAutomation/projects/1). Flujo y reglas en [`docs/BOARD.md`](docs/BOARD.md).

## Requisitos
- Node.js 22+
- pnpm
- Git
- Docker Desktop

## Arranque rápido (recomendado)

```powershell
pnpm start-project
```

Eso detiene un arranque anterior, instala dependencias, genera Prisma, levanta Postgres, aplica migraciones y espera a que API + web respondan. No corre tests ni el seed de demo.

Si solo querés rearrancar sin reinstalar:

```powershell
pnpm install
pnpm start:local
```

`start:local` levanta Postgres, aplica migraciones y arranca API + web.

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

Scripts equivalentes: `scripts/Start-Project.ps1`, `Start-VEPManager.ps1`, `Stop-VEPManager.ps1`, `Update-VEPManager.ps1`.

## Comandos manuales

```powershell
Copy-Item .env.example .env   # solo la primera vez
pnpm db:up
pnpm db:check
pnpm db:migrate
pnpm test
pnpm test:e2e
pnpm dev:api
pnpm dev:web
```

La primera vez que corras E2E:

```powershell
pnpm --filter @vep/e2e install-browsers
```

Usuarios ficticios para desarrollo (solo con `APP_ENV=local`):

```powershell
pnpm db:seed:demo
```

Crea dos estudios ficticios con un admin, contadoras y clientes de prueba. Muestra contraseñas aleatorias **una sola vez**: volver a correrlo las rota y cierra sus sesiones.

Recorrido de demo (datos ficticios): login → bienvenida → Clientes → alta → cambiar medio de pago → desactivar y reactivar. En Clientes también se puede descargar la plantilla e importar un `.xlsx` ficticio. En **Lote del mes** se ve la lista simulada de clientes activos, se confirma el OK y se puede marcar a mano quién ya recibió el instrumento; todavía no genera ni envía mensajes. En **Actividad** se ven las últimas acciones del estudio. El admin también puede ir a Miembros, crear una invitación y copiar el enlace. No pegues las contraseñas del seed en el repo ni en tickets.

Plantilla de importación: [`apps/web/public/plantillas/clientes-vep-manager.xlsx`](apps/web/public/plantillas/clientes-vep-manager.xlsx). Encabezados: `CLIENTE`, `CUIT`, `CLAVE` (vacía), `MEDIO DE PAGO`, `TELEFONO`, `EMAIL` (opcional). Medios: `QR`, `LINK`, `BANELCO`. No subas el Excel real de la contadora ni claves al repo.

`pnpm test` necesita Postgres levantado (`pnpm db:up`). Los tests de integración usan `vep_manager_test` (`DATABASE_URL_TEST`). `pnpm test:e2e` usa `vep_manager_e2e` (`DATABASE_URL_E2E`) y no toca la base de desarrollo. No apuntes esas variables a bases con datos reales.

Esas dos bases se crean solas en un volumen nuevo de Docker. Si el volumen ya existía, `pnpm test` y `pnpm test:e2e` las crean con `pnpm db:ensure-test` (no borra datos de `vep_manager`).

Postgres local usa el puerto **5434** (para no chocar con otros Postgres en 5432/5433). Ver `.env.example`.

## Estructura

| Ruta | Rol |
|---|---|
| `apps/web` | Panel Astro + React |
| `apps/api` | Fastify: auth, permisos, clientes |
| `packages/database` | Prisma + migraciones |
| `packages/business-rules` | CUIT, celular, medios de pago, validación de cliente e importación |
| `packages/shared` | Tipos compartidos |
| `e2e` | Playwright: POM, datos, helpers y specs |
| `ai/agents` | Roles de asistencia IA |
| `ai/skills` | Procedimientos reutilizables |
| `docs/` | Arquitectura, seguridad, discovery, diseño, sesión asistida |

## Seguridad
- No subir contraseñas, cookies, tokens, CUIT completos ni capturas con datos personales.
- No guardar secretos en Git.
- No importar ni almacenar claves fiscales.
- No automatizar ni eludir CAPTCHA, MFA u otros controles.
- Ante dudas de autorización, detenerse y validar con la contadora y asesoramiento profesional.
