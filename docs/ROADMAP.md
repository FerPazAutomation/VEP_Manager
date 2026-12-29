# Roadmap inicial

## Etapa 0 — Descubrimiento (antes de automatizar)
- Observar flujo manual completo.
- Documentar pantallas, decisiones, entradas, salidas y errores.
- Confirmar opciones de QR y VEP disponibles.
- Confirmar significado de “Pago Link”.
- Validar mecanismo de autorización ARCA/delegación y condiciones de uso.
- Definir cuándo se consulta y cuándo se genera.
- Definir si requiere aprobación humana.

**Estado 2026-12-22:** el flujo de generación y el contenido del WhatsApp están descriptos. La contadora probó Afippi: consulta datos de ARCA con CUIT + clave guardada, y **no genera VEP** (D-021). Rechazó delegar servicios a su CUIT (D-025). D-006 sigue abierto: falta un acceso autorizado que no guarde claves. El calendario de feriados del vencimiento (D-024) y el canal automático de WhatsApp siguen pendientes.

**Estado 2026-12-28:** Fernando eligió diseñar sesión asistida (D-029): la persona inicia sesión en ARCA y el sistema no guarda la clave. D-006 sigue bloqueante. No hay automatización ARCA ni envío automático. Detalle en `docs/ASSISTED_SESSION.md`.

**Salida:** flujo validado por la contadora, reglas pendientes identificadas y casos de prueba.

## Etapa 1 — Fundaciones
- Monorepo y tooling.
- App web/API mínima.
- PostgreSQL local y migraciones.
- CI y tests base.
- Documentación de arquitectura y seguridad.

## Etapa 2 — Panel sin ARCA
- Organizaciones y usuarios internos.
- CRUD de clientes con datos ficticios.
- Preferencias de pago.
- Dashboard de lotes simulado: implementado, pendiente de QA. Lista clientes activos del mes; no genera ni envía.
- Auditoría básica: implementada, pendiente de QA. Login, clientes, invitaciones y lote; sin secretos ni CUIT completo.
- Importar Excel ficticio sin persistir claves (D-010, D-026, D-027): implementado, pendiente de QA.
- Email opcional de clientes (D-028): ABM e import, sin envío automático.
- Confirmar lote simulado (D-005): implementado, pendiente de QA. Registra el OK; no genera ni envía.
- Marcar envío a mano (D-009): implementado, pendiente de QA. No manda WhatsApp ni email.

## Etapa 3 — Consulta supervisada
- Diseñar acceso autorizado: candidata D-029 documentada; D-006 sigue bloqueante.
- Navegación Playwright aislada: no implementar mientras D-006 siga bloqueante.
- Lectura/validación de información CCMA.
- Manejo de pausas y autenticación asistida (la persona inicia sesión en ARCA; el sistema no custodia la clave).

## Etapa 4 — Generación individual
- Probar QR individual.
- Probar VEP por cada red confirmada.
- Verificar instrumento y evitar duplicados.

## Etapa 5 — Lotes y scheduler
- Cola de trabajos.
- Worker aislado por contribuyente.
- Reintentos seguros y estados UNKNOWN/REQUIRES_REVIEW.
- Calendario hábil configurable.

## Etapa 6 — SaaS comercial
- Multi-tenant reforzado/RLS.
- Roles, auditoría, backups y monitoreo.
- Revisión legal, seguridad, privacidad y condiciones de uso.
- Suscripciones y onboarding.
