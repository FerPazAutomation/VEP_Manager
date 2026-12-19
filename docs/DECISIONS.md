# Registro de decisiones

| ID | Decisión | Estado | Responsable/fecha | Evidencia |
|---|---|---|---|---|
| D-001 | Stack TypeScript y monorepo modular | Confirmado (fundaciones) | Fernando / 2026-12-18 | pnpm workspaces, Astro + React, Fastify, PostgreSQL + Prisma (`organizations`), scripts Start/Stop/Update. |
| D-015 | Paleta visual del portal | Propuesta | Fernando / 2026-12-18 | Navy `#1a1f36` + acento naranja `#e85d04` (ver `docs/DESIGN.md`). Ajustable. |
| D-002 | Fecha operativa del estudio | Confirmado | Fernando / 2026-12-18 | Los reportes para generar QR/VEP se habilitan desde el **primer día calendario** del mes. |
| D-003 | Regla de consulta y generación | Confirmado (MVP) | Contadora / 2026-12-18 | Período = mes corriente. Flujo: Cálculo de Deuda → Volante de Pago → seleccionar período (autoselección de conceptos) → Generar VEP o QR → elegir medio → confirmar envío a entidad. |
| D-004 | “Pago Link” = PAGAR/Red Link | Confirmado | Contadora / 2026-12-18 | Pago Link = pagar con Red Link. |
| D-005 | Aprobación previa a generar | Confirmado (producto) | Fernando / 2026-12-18 | Hoy no requiere aprobación extra en ARCA. En el producto, el lote se dispara **con confirmación**: mostrar lista (cliente + medio) y pedir OK antes de procesar. |
| D-006 | Acceso autorizado a ARCA/delegación | Bloqueante de producto | Estudio + asesoramiento | Se evaluó importar claves, cifrarlas y borrarlas tras el lote. **No se acepta:** la regla de no almacenar claves fiscales se mantiene. Automatizar ARCA requiere validar autorización/términos y un acceso que no custodie claves de clientes (p. ej. delegación o sesión asistida). |
| D-007 | Alcance de clientes a procesar | Confirmado (MVP) | Contadora / 2026-12-18 | Procesar **todos** los de la lista (~64). No excluir por historial de pago. |
| D-008 | Medios de pago | Confirmado | Contadora / 2026-12-18 | UI “Seleccionar medio de pago”: **Pago con QR**, **PAGAR (Red Link)**, **PagoMisCuentas (Banelco)**. Otros medios visibles no se usan. Preferencia por cliente, editable. |
| D-009 | Entrega al cliente | Confirmado (necesidad) / fase posterior | Contadora / 2026-12-18 | Hoy: captura/PDF + WhatsApp manual. Producto: registrar si el QR/VEP **se envió** al cliente. Envío automático WhatsApp = fase posterior; en MVP se puede marcar ENVIADO a mano. |
| D-010 | Fuente de datos inicial | Confirmado | Fernando / 2026-12-18 | Importar listado con clientes, medio de pago favorito y celular. **No** importar ni persistir claves fiscales, ni siquiera cifradas o con borrado posterior. Si el Excel actual trae clave, esa columna se ignora. |
| D-011 | Criterio de “procesado” actual | Confirmado (producto) | Fernando / 2026-12-18 | Registrar generación y envío. Si el cliente avisa que pagó: estado **PAGADO (pendiente de impacto)** hasta que impacte en ARCA. |
| D-012 | Duplicados / re-generación | Confirmado (parcial) | Fernando / 2026-12-18 | Regenerar varias veces **no rompe** el portal; no es ideal. Tras el pago hay demora de impacto. El producto debe mostrar historial/último envío, no bloquear regeneración sin regla de negocio adicional. |
| D-013 | Mapeo medio → instrumento | Confirmado | Fernando / 2026-12-18 | **PAGAR** o **PagoMisCuentas** → generar VEP. **Pago con QR** (billeteras, p.ej. Mercado Pago) → generar QR. En el Excel el medio favorito indica qué generar. |
| D-014 | Idea de MVP de producto | Confirmado (alcance panel) | Fernando / 2026-12-18 | Login SaaS, admin da permisos, contadora ve bienvenida, importa listado sin claves, confirma lote, ve estados y marca PAGADO. Automatización ARCA espera D-006 y un modelo de acceso sin claves de clientes. |
