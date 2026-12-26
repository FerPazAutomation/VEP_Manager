# Diseño visual — referencia inicial

Paleta inspirada en el look de referencia (estudio contable: navy + acento naranja). Se puede ajustar después.

## Tokens

| Token | Valor | Uso |
|---|---|---|
| `--vep-navy` | `#1a1f36` | Fondo principal / branding oscuro |
| `--vep-navy-deep` | `#12162a` | Overlay / superficies más oscuras |
| `--vep-accent` | `#e85d04` | CTA, subrayados, estado activo |
| `--vep-accent-hover` | `#f48c06` | Hover de acentos |
| `--vep-text` | `#ffffff` | Texto sobre navy |
| `--vep-text-muted` | `#a8b0c4` | Texto secundario |
| `--vep-surface` | `#ffffff` | Paneles claros |
| `--vep-ink` | `#1a1f36` | Texto sobre superficie clara |

## Tipografía (propuesta)

- Títulos: sans-serif bold (se definirá fuente concreta en el panel).
- Cuerpo: sans-serif legible.
- Evitar Inter/Roboto/Arial por defecto cuando se elija tipografía definitiva.

## Alcance actual

- Tokens en `apps/web/src/styles/tokens.css`; componentes base (panel, botón, campos, alertas) en `app.css`.
- Pantallas: `/login`, `/bienvenida`, `/clientes`, `/lotes`, `/auditoria`, `/miembros` (solo admin) y `/invitar`.
- Navegación: Inicio / Clientes / Lote del mes / Actividad / Miembros (admin) en el encabezado.
- Tipografía: por ahora la del sistema (`Segoe UI` / `system-ui`). Falta elegir la fuente definitiva.
