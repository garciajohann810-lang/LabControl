# INFORME TAREA REP-01: Historial y Reportes

## 1. Descripción de la Tarea
Implementación y verificación del módulo de reportes e historial (`REP-01`) de LabControl, permitiendo consultas seguras y de solo lectura basadas en `audit_logs` y `loans` con estricta segmentación por rol:
- **`ROLE_ALUMNO`**: Visualiza exclusivamente sus propios préstamos e historial de auditoría asociado.
- **`ROLE_DOCENTE`**: Visualiza exclusivamente los préstamos y solicitudes dirigidos a él, así como su historial de auditoría correspondiente.
- **`ROLE_ENCARGADO` y `ROLE_ADMIN`**: Tienen acceso al historial general de préstamos, listado de préstamos activos, reportes de uso de recursos por frecuencia/cantidad, registro de incidencias y la traza completa de auditoría. Permite filtrado opcional por tipo (`?type=active`).

## 2. Archivos Creados / Modificados
- `backend/src/modules/reports/report.routes.js`: Definición de la ruta GET `/api/reports` protegida con autenticación y permisos por rol.
- `backend/src/modules/reports/report.controller.js`: Controlador que intercepta la petición y delega al servicio.
- `backend/src/modules/reports/report.service.js`: Lógica de negocio y segmentación estricta de alcance según el rol del usuario autenticado.
- `backend/src/modules/reports/report.repository.js`: Capa de acceso a datos utilizando Prisma para consultas eficientes en `loans`, `audit_logs`, `incidents` y agregaciones de uso de recursos (`groupBy`).
- `backend/tests/reports.test.js`: Suite automatizada de pruebas de integración con Supertest validando el acceso correcto y las restricciones por rol.

## 3. Resultado de las Pruebas
- Ejecución de `npm test`: **6 suites de prueba exitosas, 49/49 pruebas pasadas** (incorporando las 5 nuevas pruebas específicas de `REP-01` sin duplicar las 44 existentes).
- Validación de aislamiento por rol completada con éxito (alumnos y docentes ven estrictamente su propio ámbito; encargado y admin obtienen la visión general y analítica).
