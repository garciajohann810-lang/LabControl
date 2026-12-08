# INFORME TAREA TEST-01: Pruebas Automatizadas del Backend (Reglas de Negocio RN-01 a RN-05)

## 1. Descripción de la Tarea
Validación y consolidación de la suite automatizada de pruebas del backend (`TEST-01`), ejecutada con Jest y Supertest sobre la base de datos de pruebas (`labcontrol_test`), cubriendo rigurosamente las reglas de negocio RN-01 a RN-05, los permisos de seguridad por rol y la transacción atómica de entrega y devolución.

## 2. Reglas de Negocio Verificadas
- **RN-01 (Docente responsable válido):** Validación estricta que exige que la solicitud indique un usuario con rol `ROLE_DOCENTE` activo.
- **RN-02 (Préstamo Aprobado):** Restricción que impide entregar solicitudes que no se encuentren previamente aprobadas (`APROBADA`).
- **RN-03 (Límite de préstamos):** Restricción de máximo 2 préstamos activos o pendientes simultáneos por alumno.
- **RN-04 (Vigencia de entrega / Vencida):** Si transcurren más de 60 minutos desde la hora acordada (`scheduledAt`) sin realizar la entrega, la solicitud pasa automáticamente a estado `VENCIDA`.
- **RN-05 (Disponibilidad real de recursos):** Verificación de stock disponible para recursos de tipo `CANTIDAD` (con actualización condicional para prevenir stock negativo) y verificación de estado `DISPONIBLE` en unidades específicas para recursos de tipo `SERIE`, evitando además recursos dados de baja, dañados o en mantenimiento.

## 3. Archivos de Pruebas Integrados (`backend/tests/`)
- `health.test.js`: Verificación de salud y conectividad con la base de datos.
- `auth_users.test.js`: Pruebas de registro, login (AUTH-01, AUTH-02) y gestión de usuarios / listado de docentes activos (USER-01, USER-02).
- `inventory_loans.test.js`: Pruebas de CRUD de inventario (INV-01, INV-02) y solicitudes de préstamo / reglas de negocio RN-01, RN-03, RN-05 (LOAN-01, LOAN-02).
- `deliveries.test.js`: Pruebas de entrega atómica (DELIV-01) y vigencia (RN-04).
- `returns.test.js`: Pruebas de devoluciones e incidencias por serie y cantidad (DELIV-02).
- `reports.test.js`: Pruebas del historial y reportes por rol (REP-01).

## 4. Resultado de la Ejecución
- Comando ejecutado: `npm test` dentro de `LabControl/backend`.
- Resultado final: **6 Test Suites Passed, 49 Tests Passed (100% de éxito)**.
