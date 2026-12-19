# Modelo de datos — mapa objetivo

Lista de entidades previstas (manual previo + discovery). **Solo `organizations` está en Prisma hoy.**

| Entidad | Qué representa | Estado en código |
|---|---|---|
| `organizations` | Estudios contables (tenant) | Base Prisma |
| `users` | Personas que inician sesión en el SaaS | Pendiente |
| `memberships` | Usuario ↔ organización ↔ rol | Pendiente |
| `clients` | Contribuyentes del estudio | Pendiente |
| `client_authorizations` | Mecanismo autorizado para operar | Pendiente |
| `client_payment_preferences` | QR / PAGAR / PagoMisCuentas | Pendiente |
| `tax_periods` | Períodos consultados | Pendiente |
| `vep_batches` | Lotes mensuales o manuales | Pendiente |
| `vep_requests` | Solicitudes dentro de un lote | Pendiente |
| `automation_jobs` | Trabajos del worker | Pendiente |
| `veps` | Instrumentos generados | Pendiente |
| `vep_obligations` | Obligaciones del instrumento | Pendiente |
| `automation_events` | Eventos técnicos/funcionales | Pendiente |
| `audit_logs` | Acciones relevantes | Pendiente |
| `notifications` | Avisos | Pendiente |
| `subscriptions` | Planes comerciales | Futuro |

## Reglas

- Toda fila de negocio de un estudio lleva `organization_id`.
- **No** hay columna ni tabla de claves fiscales.
- CUIT completo: minimizar en logs; en UI preferir enmascarado.
