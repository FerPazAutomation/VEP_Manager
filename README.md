# VEP Manager

Repositorio de trabajo para el MVP de VEP Manager.

## Estado
Hay documentación de discovery y **fundaciones locales**: monorepo, web mínima, API con healthcheck y PostgreSQL en Docker.

**Todavía no** hay login, importación de clientes, automatización ARCA/CCMA ni generación de VEP/QR. No ingresar credenciales reales.

## Requisitos
- Node.js 22+ (en este equipo se verificó Node 26)
- pnpm
- Git
- Docker Desktop

## Cómo levantar en local

1. Copiar variables de ejemplo (sin secretos fiscales):

```powershell
Copy-Item .env.example .env
```

2. Levantar PostgreSQL:

```powershell
pnpm db:up
pnpm db:check
```

`db:check` debe mostrar `accepting connections`.

3. Instalar dependencias:

```powershell
pnpm install
```

4. En una terminal, API:

```powershell
pnpm dev:api
```

Probar: [http://127.0.0.1:3001/health](http://127.0.0.1:3001/health)  
Debe responder `{"status":"ok","service":"api"}`.

5. En otra terminal, web:

```powershell
pnpm dev:web
```

Abrir [http://localhost:4321](http://localhost:4321).  
Si la API está arriba, la página indica que respondió ok.

6. Tests:

```powershell
pnpm test
```

## Seguridad
- No subir contraseñas, cookies, tokens, CUIT completos ni capturas con datos personales.
- No guardar secretos en Git.
- No importar ni almacenar claves fiscales.
- No automatizar ni eludir CAPTCHA, MFA u otros controles.
- Ante dudas de autorización, detenerse y validar con la contadora y asesoramiento profesional.
