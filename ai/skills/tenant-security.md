# Skill: tenant-security

Cómo probar que un estudio no puede ver ni modificar datos de otro.

## Regla
El `organizationId` de una operación sale **siempre** de la sesión (`request.auth`).
Nunca de la URL, query, body o headers enviados por el navegador.

## Casos mínimos por cada recurso nuevo (tests de API)
1. Sin sesión → 401.
2. Rol sin permiso → 403.
3. Listar: usuario del estudio A solo ve registros de A.
4. Leer/editar por ID un registro del estudio B estando logueado en A → **404** (no 403:
   no revelar que existe).
5. Enviar `organizationId` de B en query/body → se ignora; el registro queda en A.
6. Unicidad por estudio: el mismo valor (p. ej. CUIT) puede existir en A y en B.

## Implementación
- Consultas con `where: { id, organizationId }`; para updates usar `updateMany` con ambos
  campos o verificar pertenencia antes.
- Los schemas de entrada (zod) no aceptan `organizationId`.
