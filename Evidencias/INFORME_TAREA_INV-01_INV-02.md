# INFORME DE TAREA: INV-01 y INV-02 (Módulo de Inventario)

- **Fecha:** 08/12/2026
- **Módulo:** Inventario / Recursos y Transiciones (INV-01, INV-02)
- **Estado:** Completado exitosamente

## 1. Resumen de la Implementación
1. **Servicio de Auditoría Compartido (`backend/src/shared/audit.service.js`):** Implementado para registrar en la tabla `audit_logs` las acciones críticas de los usuarios con identificador de usuario, préstamo asociado, acción, tabla objetivo, ID objetivo, estado anterior, nuevo estado y detalles en formato JSON.
2. **Módulo Inventory (`backend/src/modules/inventory/`):**
   - **Repositorio, Servicio, Controlador y Rutas:** Organizados bajo la arquitectura por capas y validados con Zod (`inventory.validation.js`).
   - **Tipos de Recursos:** Soporte para recursos tipo `SERIE` (con unidades físicas asociadas en `serial_units`, cada una con `serial_number` único y estado) y recursos tipo `CANTIDAD` (con control de `stockTotal`, `stockAvailable`, `stockDamaged`, `stockMaintenance`).
   - **Permisos por Rol:** CRUD completo y baja lógica (`active = false`) restringidos exclusivamente a `ROLE_ADMIN`. Consulta con disponibilidad (`stockAvailable` o unidades disponibles) disponible para todos los roles autenticados.
   - **INV-02 Transiciones de Estado:** Transiciones entre `DANADO` y `MANTENIMIENTO`, y de `MANTENIMIENTO` a `DISPONIBLE` permitidas para `ROLE_ENCARGADO` y `ROLE_ADMIN`. La baja (`BAJA`) está permitida exclusivamente a `ROLE_ADMIN` y se bloquea estrictamente si la unidad o cantidad se encuentra en estado `PRESTADO`. Para recursos por cantidad, el endpoint recibe la cantidad y valida contra el stock del estado de origen.

## 2. Resultado de las Pruebas
- Se ejecutó la suite completa de pruebas automatizadas con Jest y Supertest sobre la base de datos de prueba (`labcontrol_test`).
- **Pruebas específicas:**
  - Verificación de visibilidad del inventario con disponibilidad para todos los roles.
  - Validación de que solo `ROLE_ADMIN` puede crear y dar de baja lógicamente recursos.
  - Validación de transiciones de estado para recursos tipo serie y cantidad.
  - Validación de restricciones de baja (`ROLE_ADMIN` exclusivo y bloqueo ante estado `PRESTADO`).
- **Resultado:** 100% de las pruebas pasaron satisfactoriamente (`npm test` completado sin errores).
