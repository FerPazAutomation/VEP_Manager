# Skill: review-workflow

Cómo el `coordinator` organiza una ronda de revisión con roles senior.

## 1. Preparar el paquete de contexto (igual para todos)
- Qué problema resuelve el cambio (2–3 líneas)
- Lista de archivos tocados (o `git diff --stat` del rango)
- Decisiones aplicables (D-xxx) y restricciones de `AGENTS.md`
- Qué se le pide al rol: su archivo en `ai/agents/<rol>.md`

No incluir contraseñas, tokens, cookies ni CUIT reales.

## 2. Elegir roles
Usar la tabla "Qué roles convocar" de `ai/agents/coordinator.md`. Mínimo dos roles por cambio;
`security-reviewer` siempre que toque auth, permisos, tenant o datos personales.

## 3. Pedir la revisión
Cada rol revisa en modo **solo lectura** y devuelve hallazgos con:
`[severidad] archivo:línea — problema — sugerencia`
Severidades: `bloqueante`, `mejora`, `nit`, `decisión-humana`.

## 4. Consolidar
- Deduplicar hallazgos repetidos entre roles.
- `bloqueante`: corregir y volver a correr tests.
- `mejora`: corregir si es barata y no amplía alcance; si no, anotar.
- `nit`: opcional.
- `decisión-humana`: listar en la entrega, no resolver.
- Si dos roles se contradicen, decide el coordinator con criterio de `AGENTS.md`
  (seguridad > correctitud > simplicidad > velocidad) y lo explica.

## 5. Registrar
En la entrega, sección "Revisión del equipo": qué se corrigió, qué quedó pendiente y por qué.
