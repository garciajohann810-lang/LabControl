# Informe de Tarea: FE-02-ALUMNO Vistas del alumno

## 1. Identificación de la Tarea
- **ID de Tarea:** FE-02-ALUMNO
- **Fase:** Fase 9 (Frontend)
- **Fecha:** 8 de diciembre de 2026.

## 2. Descripción de los Trabajos Realizados
- **Pantalla `AlumnoDashboard.jsx`:**
  - Consulta del catálogo de inventario con disponibilidad real y distinción de recursos serializados y por cantidad.
  - Listado de docentes activos para la asignación de asesoría (RN-01).
  - Creación de nuevas solicitudes de préstamo especificando recurso, docente, fecha/hora acordada y cantidad.
  - Visualización del listado de solicitudes propias con sus respectivos estados (`PENDIENTE`, `APROBADA`, `RECHAZADA`, `CANCELADA`).
  - Funcionalidad para cancelar solicitudes en estado `PENDIENTE`.

## 3. Resultados y Verificación
- **Integración:** Consumo correcto de los endpoints `/api/inventory`, `/api/users/teachers`, `/api/loans` y `/api/loans/my` utilizando el cliente `fetch` configurado en FE-01.
- **Compilación:** Verificación con `npx vite build` completada sin errores.
