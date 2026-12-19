# Skills — procedimientos reutilizables

Una skill describe **cómo** resolver una tarea concreta. El flujo de producción debe ser determinístico y testeable; la IA no reemplaza el worker.

| Skill | Uso |
|---|---|
| `arca-authentication` | Procedimiento documentado de autenticación **permitida** (pendiente D-006) |
| `ccma-debt-calculation` | Interpretar obligaciones (validar con contadora) |
| `vep-generation` | Pasos y validaciones de generación |
| `vep-verification` | Comprobar que el instrumento existe y corresponde |
| `playwright-debugging` | Selectores, esperas y traces |
| `tenant-security` | Pruebas de aislamiento entre organizaciones |

Crear el archivo de cada skill cuando la etapa correspondiente arranque. No inventar comportamiento del portal.
