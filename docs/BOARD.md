# Tablero de trabajo (GitHub)

El seguimiento del equipo vive en GitHub, no en una app dentro de VEP Manager.

- Issues: https://github.com/FerPazAutomation/VEP_Manager/issues
- Tablero: https://github.com/users/FerPazAutomation/projects/1

El repositorio es **público**. En tickets no van contraseñas, cookies, tokens, CUIT reales, claves fiscales ni capturas con datos personales.

## Roles

| Quién | Qué hace |
|---|---|
| Fernando | Prioriza, mueve a **Hecho** o devuelve, y hace QA. |
| IA | Lee el tablero al empezar, implementa **un** ticket en **Haciéndose**, y al terminar lo pasa a **En QA** con cómo verificar. |

La IA no cierra tickets. Un merge de PR **no** equivale a Hecho.

## Columnas

1. **Por hacer** — backlog priorizado.
2. **Haciéndose** — un solo ticket activo.
3. **En QA** — listo para verificar.
4. **Hecho** — cerrado por Fernando.

Un ticket bloqueado sigue en **Por hacer** con la label `bloqueado`.

## Ficha de cada ticket

El título usa `VEP-nnn: resumen`. El número de GitHub (`#12`) puede ser distinto; el ID de equipo es `VEP-nnn`.

Campos:

- ID
- Título
- Estado (columna del Project)
- Dueño: `Fernando` o `IA`
- Etapa del roadmap
- Decisiones (`D-xxx`)
- Criterios de aceptación
- Cómo verificar
- Enlaces a commit o PR cuando existan

Plantilla: `.github/ISSUE_TEMPLATE/vep-ticket.md`

## Flujo diario

1. Al empezar un chat, leer issues abiertos y el Project.
2. Fernando elige el ticket de **Por hacer** o confirma el que ya está en **Haciéndose**.
3. La IA mueve ese ticket a **Haciéndose** y trabaja solo ese incremento.
4. Con tests y explicación de cómo probar, la IA mueve a **En QA**.
5. Fernando verifica. Si pasa, mueve a **Hecho**. Si no, lo devuelve a **Haciéndose** con el hallazgo.

Mover una tarjeta a **Hecho** cierra el issue. Un merge de PR ya no cierra el ticket: eso lo define el QA. En el PR se puede citar `VEP-nnn` y `#número`.

## Comandos útiles

Hace falta GitHub CLI (`gh`) autenticado, con permiso de `repo` y `project`.

```powershell
gh issue list --repo FerPazAutomation/VEP_Manager --state open
gh project list --owner FerPazAutomation
gh project item-list 1 --owner FerPazAutomation
```

Si `gh` no se reconoce en una terminal nueva, cerrar y reabrir la terminal. Quedó instalado en `%LOCALAPPDATA%\Programs\GitHubCLI\bin`.

## Qué no va en el tablero

- El roadmap de producto (`docs/ROADMAP.md`) y las decisiones (`docs/DECISIONS.md`) siguen siendo la fuente de alcance.
- No se automatiza ARCA mientras D-006 siga bloqueante.
- No se guardan claves fiscales. La candidata de acceso es sesión asistida (D-029): login humano en ARCA.
- No se pegan secretos del seed ni de `.env`.
