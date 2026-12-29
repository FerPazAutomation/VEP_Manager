# Estados de un trabajo (automatización)

Referencia de producto. Aún no hay worker ARCA; estos estados se usarán cuando exista la cola.

| Estado | Significado | Acción esperada |
|---|---|---|
| `PENDING` | Creado, todavía no iniciado | Esperar worker |
| `WAITING_AUTHENTICATION` | Falta autenticación o intervención autorizada | Acción humana |
| `RUNNING` | El worker está ejecutando el flujo | Monitorear; no duplicar |
| `VERIFYING` | Se está comprobando el resultado | Consultar evidencia |
| `COMPLETED` | Resultado verificado | Mostrar confirmación |
| `FAILED` | Fallo conocido y clasificado | Mostrar causa; reintentar solo si es seguro |
| `UNKNOWN` | No se sabe si la acción se completó | **No** reintentar a ciegas; revisión manual |
| `REQUIRES_REVIEW` | Hace falta decisión humana | Bandeja de revisión |
| `CANCELLED` | Cancelado antes de completar | Registrar quién y por qué |

## FAILED vs UNKNOWN

- **FAILED:** sabemos que no se completó.
- **UNKNOWN:** pudo haberse completado, pero no lo confirmamos.

En generación de VEP/QR, esa diferencia evita duplicados.

## Estados de producto del panel (seguimiento humano)

Además de los estados del job técnico, el panel MVP usa:

| Estado | Quién lo pone | Significado |
|---|---|---|
| `PENDIENTE` | Sistema | Aún no se generó el mes |
| `GENERADO` | Sistema | Hay N° VEP / QR |
| `ENVIADO` | Contadora (MVP) | Ya se mandó por WhatsApp o email. Mientras no hay generación, se puede marcar a mano después de confirmar el lote |
| `PAGADO_PENDIENTE_IMPACTO` | Contadora | El cliente dijo que pagó; ARCA puede no haber impactado |

Para la contadora, hoy el cierre operativo es `GENERADO` + `ENVIADO` (D-011, D-022). `PAGADO_PENDIENTE_IMPACTO` puede implementarse después.
