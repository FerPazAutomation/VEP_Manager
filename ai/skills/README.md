# Skills — procedimientos reutilizables

Una skill describe **cómo** resolver una tarea concreta. El flujo de producción debe ser determinístico y testeable; la IA no reemplaza el worker.

| Skill | Uso | Estado |
|---|---|---|
| `review-workflow` | Ronda de revisión del equipo senior, coordinada por `coordinator` | Activa |
| `feature-spec` | Historia + criterios de aceptación antes de codificar (BA/PM) | Activa |
| `e2e-playwright` | Convenciones de POM, datos, selectores y esperas | Activa |
| `tenant-security` | Pruebas de aislamiento entre organizaciones | Activa |
| `arca-authentication` | Procedimiento documentado de autenticación **permitida** (pendiente D-006) | Pendiente |
| `ccma-debt-calculation` | Interpretar obligaciones (validar con contadora) | Pendiente |
| `vep-generation` | Pasos y validaciones de generación | Pendiente |
| `vep-verification` | Comprobar que el instrumento existe y corresponde | Pendiente |
| `playwright-debugging` | Selectores, esperas y traces | Pendiente |

Crear el archivo de cada skill pendiente cuando la etapa correspondiente arranque. No inventar comportamiento del portal.
