# Modelo de datos — mapa objetivo

Lista de entidades previstas (manual previo + discovery).

| Entidad | Qué representa | Estado en código |
|---|---|---|
| `organizations` | Estudios contables (tenant) | Prisma |
| `users` | Personas que inician sesión en el SaaS (email único, `password_hash` scrypt) | Prisma |
| `memberships` | Usuario ↔ organización ↔ rol (`ORG_ADMIN` / `ACCOUNTANT`), única por par | Prisma |
| `sessions` | Sesión del SaaS colgada de una membresía; guarda solo el hash del token, vencimiento absoluto y última actividad | Prisma |
| `clients` | Contribuyentes del estudio (`organization_id`, nombre, CUIT, celular, medio de pago preferido, `is_active`) | Prisma |
| `invitations` | Invitación a un estudio: email, rol, hash del token, vencimiento, aceptación o revocación | Prisma |
| `client_authorizations` | Mecanismo autorizado para operar | Pendiente |
| `client_payment_preferences` | Cubierto por `clients.preferred_payment_method` (D-008); tabla aparte no hace falta en el MVP | Incluido en `clients` |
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
- El tenant activo de una petición sale de la sesión (`sessions.membership_id`), nunca de un parámetro enviado por el navegador.
- No se puede borrar una organización con miembros (`Restrict`). Quitar una membresía elimina sus sesiones (`Cascade`).
- Roles por organización. No existe todavía un rol global de plataforma.
- CUIT: 11 dígitos, único **por estudio** (`@@unique([organizationId, cuit])`). El mismo CUIT puede existir en otro estudio.
- Clientes: no hay borrado físico; se desactivan (`is_active = false`).
- Nunca hay columna de clave fiscal.
