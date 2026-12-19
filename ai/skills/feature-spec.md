# Skill: feature-spec

Plantilla corta para especificar una funcionalidad antes de codificar (BA + PM).

```markdown
## <Nombre de la funcionalidad>

**Como** <rol: ORG_ADMIN / ACCOUNTANT>
**quiero** <acción>
**para** <beneficio para el estudio>

### Criterios de aceptación
- Dado <contexto>, cuando <acción>, entonces <resultado observable>.
- ... (incluir al menos un caso de error y uno de permisos)

### Reglas de negocio
| Regla | Fuente (D-xxx / discovery) | Estado (confirmada / pendiente) |

### Fuera de alcance
- ...

### Datos
- Campos, validaciones, qué NO se guarda (claves fiscales: nunca).

### Preguntas abiertas para la contadora
- ...
```
