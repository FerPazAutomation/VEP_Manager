# Modelo de datos — mapa objetivo

Lista de entidades previstas (manual previo + discovery).

| Entidad | Qué representa | Estado en código |
|---|---|---|
| `organizations` | Estudios contables (tenant) | Prisma |
| `users` | Personas que inician sesión en el SaaS (email único, `password_hash` scrypt) | Prisma |
| `memberships` | Usuario ↔ organización ↔ rol (`ORG_ADMIN` / `ACCOUNTANT`), única por par | Prisma |
| `sessions` | Sesión del SaaS colgada de una membresía; guarda solo el hash del token, vencimiento absoluto y última actividad | Prisma |
| `clients` | Contribuyentes del estudio (`organization_id`, nombre, CUIT, celular, email, medio de pago preferido, `is_active`) | Prisma |
| `invitations` | Invitación a un estudio: email, rol, hash del token, vencimiento, aceptación o revocación | Prisma |
| `client_authorizations` | Mecanismo autorizado para operar | Pendiente. Candidata: sesión asistida sin guardar clave (D-029). D-006 sigue bloqueante |
| `client_payment_preferences` | Cubierto por `clients.preferred_payment_method` (D-008); tabla aparte no hace falta en el MVP | Incluido en `clients` |
| `tax_periods` | Períodos consultados | Pendiente |
| `vep_batches` | Lotes mensuales o manuales | Pendiente. El panel muestra un lote **simulado** derivado de clientes activos |
| `batch_confirmations` | OK humano del lote simulado del mes (`organization_id`, año, mes, quién y cuándo) | Prisma. No dispara generación |
| `batch_item_followups` | Marca manual de envío por cliente y mes | Prisma. No envía WhatsApp ni email |
| `vep_requests` | Solicitudes dentro de un lote | Pendiente |
| `automation_jobs` | Trabajos del worker | Pendiente |
| `veps` | Instrumentos generados | Pendiente |
| `vep_obligations` | Obligaciones del instrumento | Pendiente |
| `automation_events` | Eventos técnicos/funcionales | Pendiente |
| `audit_logs` | Acciones relevantes del panel (login, clientes, invitaciones, lote) | Prisma. Sin secretos ni CUIT completo |
| `notifications` | Avisos | Pendiente |
| `subscriptions` | Planes comerciales | Futuro |

## Reglas

- Toda fila de negocio de un estudio lleva `organization_id`.
- **No** hay columna ni tabla de claves fiscales.
- CUIT completo: minimizar en logs; en UI preferir enmascarado.
- El tenant activo de una petición sale de la sesión (`sessions.membership_id`), nunca de un parámetro enviado por el navegador.
- No se puede borrar una organización con miembros (`Restrict`). Quitar una membresía elimina sus sesiones (`Cascade`).
- Roles por organización. No existe todavía un rol global de plataforma.
- CUIT: 11 dígitos, único **por estudio** (`@@unique([organizationId, cuit])`). El mismo CUIT puede existir en otro estudio. ARCA rechaza un CUIT incorrecto (D-017); el panel valida el dígito verificador.
- El Excel de importación trae `CLIENTE`, `CUIT`, `MEDIO DE PAGO` y `TELEFONO`. `CLAVE` es opcional: si viene, se ignora y no hay columna ni tabla de claves fiscales (D-010, D-026, D-027). `EMAIL` es opcional después de `TELEFONO` (D-028).
- Importación: si el CUIT ya existe en el estudio, se actualizan nombre, medio de pago y, si vinieron informados, el celular y el email. Celular o email vacío en una actualización no borra el que ya estaba. Un cliente inactivo se actualiza y sigue inactivo.
- Clientes: no hay borrado físico; se desactivan (`is_active = false`).
- Nunca hay columna de clave fiscal.
