# Agentes de IA — roles

Los agentes son **roles de acompañamiento** (planificar, revisar, implementar). No operan ARCA solos ni reemplazan controles determinísticos.

Todo pedido entra por el **`coordinator`**, que reparte el trabajo y organiza la revisión con
`ai/skills/review-workflow.md`.

| Rol | Uso | Archivo |
|---|---|---|
| `coordinator` | Entrada única: planifica, asigna roles, consolida revisiones | `coordinator.md` |
| `tech-lead` | Revisión senior de diseño y código | `tech-lead.md` |
| `qa-automation-senior` | Estrategia y calidad de pruebas (unit, API, E2E) | `qa-automation-senior.md` |
| `business-analyst` | Coherencia con discovery y decisiones; reglas asumidas | `business-analyst.md` |
| `product-manager` | Alcance, valor y criterios de aceptación | `product-manager.md` |
| `security-reviewer` | Permisos, secretos, aislamiento de tenant | `security-reviewer.md` |
| `architect` | Límites entre módulos y decisiones técnicas | `architect.md` |
| `qa-engineer` | Casos de prueba y regresión funcional | `qa-engineer.md` |
| `backend-engineer` | API, validaciones, persistencia | (pendiente) |
| `frontend-engineer` | Paneles y formularios | (pendiente) |
| `arca-specialist` | Documentar flujo autorizado y cambios del portal | (pendiente, D-006) |
| `automation-monitor` | Analizar fallos y clasificar ejecuciones | (pendiente) |

Cada archivo de rol es una guía corta. Seguir siempre `AGENTS.md` y `docs/SECURITY.md`.
