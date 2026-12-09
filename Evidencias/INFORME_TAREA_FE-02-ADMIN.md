# INFORME DE TAREA: FE-02-ADMIN

## 1. Resumen de la Tarea
Se ha reescrito por completo el componente `AdminDashboard.jsx` desde cero, cumpliendo estrictamente con todas las especificaciones y conectando con el backend existente:
- **Gestión de Usuarios (`USER-01`):**
  - Consulta del listado de usuarios (`GET /users`).
  - Alta de usuarios (`POST /users`) con selección de nombre, correo, contraseña, rol (`ROLE_ADMIN`, `ROLE_ENCARGADO`, `ROLE_DOCENTE`, `ROLE_ALUMNO`) y estado activo (`active`).
  - Edición de usuarios (`PUT /users/:id`), cambio de rol y baja lógica (`active = false`).
- **Gestión de Recursos de Inventario (`INV-01` / `INV-02`):**
  - Consulta de recursos con soporte para inactivos (`GET /inventory?includeInactive=true`).
  - Alta de recursos (`POST /inventory`) soportando tipo `SERIE` (con array `serialNumbers`) y tipo `CANTIDAD` (con `stockTotal`).
  - Actualización (`PUT /inventory/:id`) y baja lógica (`DELETE /inventory/:id`).
- **Reportes e Historial (`REP-01`):**
  - Consulta y visualización consolidada del endpoint `GET /reports` para administradores.

## 2. Archivos Creados / Modificados
- `frontend/src/pages/AdminDashboard.jsx`: Reescrito desde cero con pestañas de Usuarios, Inventario y Reportes.

## 3. Resultados y Verificación
- **Compilación:** Verificado con éxito mediante `npm run build` (`vite build`).
- **Pruebas:** Integración completa con `/api/users`, `/api/inventory` y `/api/reports`.

