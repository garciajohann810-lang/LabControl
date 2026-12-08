
## Fase 5: Solicitudes y préstamos

### LOAN-01 Crear solicitud
- **Descripción:** el alumno elige docente (RN-01), máximo 2 préstamos activos o pendientes (RN-03), validación de disponibilidad real y de que el recurso no esté dañado, en mantenimiento o de baja (RN-05). La unidad con serie no se asigna aquí.
- **Archivos:** `backend/src/modules/loans/` (repository, service, controller, routes).
- **Depende de:** INV-01, USER-02.
- **Resultado:** solicitudes en estado `PENDIENTE` y registradas en `audit_logs`.
- **Terminada cuando:** se bloquea una tercera solicitud, una sin docente y un recurso no solicitable.
- **Pruebas:** pruebas de RN-01, RN-03 y RN-05.

### LOAN-02 Cancelar, aprobar y rechazar
- **Descripción:** el alumno cancela solo sus solicitudes pendientes; el docente aprueba o rechaza solo las dirigidas a él; el alumno solo ve las suyas (403 en las ajenas).
- **Archivos:** archivos de `loans`.
- **Depende de:** LOAN-01.
- **Resultado:** transiciones Pendiente a Aprobada, Rechazada o Cancelada.
- **Terminada cuando:** el docente B no puede resolver solicitudes del docente A.
- **Pruebas:** integración con varias cuentas de docentes y alumnos.

## Fase 6: Entregas, devoluciones e incidencias

### DELIV-01 Entrega atómica
- **Descripción:** el Encargado valida que la solicitud esté aprobada (RN-02) y revisa la vigencia: si pasaron más de 60 minutos de la hora acordada, pasa a `VENCIDA` (RN-04). Si es válida, en una sola transacción: cambia a `ENTREGADA`, asigna la unidad con serie elegida por el Encargado (queda `PRESTADO`) o descuenta `stock_disponible` con una actualización condicional para no dejar el stock en negativo, y registra en `audit_logs`.
- **Archivos:** `backend/src/modules/loans/` (servicio de entrega) y rutas.
- **Depende de:** LOAN-02.
- **Resultado:** entrega consistente entre préstamo e inventario.
- **Terminada cuando:** si falla cualquier parte, no cambia nada; las solicitudes vencidas no se entregan.
- **Pruebas:** transacción con fallo simulado, vencimiento a más de 60 minutos y stock insuficiente.

### DELIV-02 Devoluciones e incidencias
- **Descripción:** el Encargado registra la devolución (`ENTREGADA` a `DEVUELTA`). Sin daños: la unidad vuelve a Disponible o se reintegra el stock. Con daños: se registra la incidencia y la unidad o cantidad pasa a Dañado.
- **Archivos:** `backend/src/modules/incidents/` (repository, service, controller, routes) y servicio de loans.
- **Depende de:** DELIV-01.
- **Resultado:** devoluciones e incidencias registradas con historial.
- **Terminada cuando:** el inventario y `audit_logs` reflejan cada devolución.
- **Pruebas:** devolución sin daños y con daños, para serie y por cantidad.

## Fase 7: Historial y reportes

### REP-01 Historial y reportes
- **Descripción:** consultas desde `audit_logs` y `loans`: el alumno ve lo suyo, el docente lo dirigido a él, el Encargado y el Administrador el historial general, préstamos activos y reportes de uso.
- **Archivos:** `backend/src/modules/reports/` (repository, service, controller, routes).
- **Depende de:** DELIV-02.
- **Resultado:** historial y reportes por rol.
- **Terminada cuando:** cada rol ve solo lo que le corresponde.
- **Pruebas:** Postman con los 4 roles.

## Fase 8: Pruebas automatizadas del backend

### TEST-01 Reglas de negocio
- **Descripción:** pruebas Jest y Supertest sobre `labcontrol_test` para RN-01 a RN-05, permisos por rol y la transacción de entrega.
- **Archivos:** `backend/tests/*.test.js`.
- **Depende de:** REP-01, TEST-ENV-01.
- **Resultado:** suite automatizada.
- **Terminada cuando:** `npm test` pasa completo.
- **Pruebas:** `npm test`.

## Fase 9: Frontend

### FE-01 Base del frontend
- **Descripción:** React con Vite y Tailwind, `AuthContext`, `ProtectedRoute`, login y registro, redirección por rol.
- **Archivos:** `frontend/package.json`, `src/App.jsx`, `src/context/AuthContext.jsx`, `src/components/ProtectedRoute.jsx`, `src/services/api.js`.
- **Depende de:** AUTH-02.
- **Resultado:** SPA base conectada al backend.
- **Terminada cuando:** login y registro funcionan y redirigen según el rol.
- **Pruebas:** manuales con las cuentas del seed.

### FE-02-ALUMNO Vistas del alumno
- **Descripción:** catálogo, selección de docente, crear solicitud, cancelar pendientes y ver préstamos propios.
- **Depende de:** FE-01, USER-02, LOAN-02.
- **Terminada cuando:** el alumno completa el flujo de solicitud.
- **Pruebas:** manuales en navegador.

### FE-02-DOCENTE Vistas del docente
- **Descripción:** bandeja de solicitudes dirigidas a él con aprobar y rechazar.
- **Depende de:** FE-01, LOAN-02.
- **Terminada cuando:** el docente resuelve solo sus solicitudes.
- **Pruebas:** manuales.

### FE-02-ENCARGADO Ventanilla del encargado
- **Descripción:** validar solicitudes aprobadas, registrar entregas (eligiendo la unidad con serie), devoluciones e incidencias, y cambiar estados de mantenimiento.
- **Depende de:** FE-01, DELIV-02, INV-02.
- **Terminada cuando:** el flujo de entrega y devolución funciona desde la interfaz.
- **Pruebas:** manuales, con y sin daños.

### FE-02-ADMIN Panel del administrador
- **Descripción:** usuarios, CRUD de inventario, mantenimiento y baja, y reportes.
- **Depende de:** FE-01, USER-01, INV-02, REP-01.
- **Terminada cuando:** cada operación del Administrador en la matriz tiene pantalla.
- **Pruebas:** manuales.

(Archivos de la Fase 9: páginas en `frontend/src/pages/`, componentes en `frontend/src/components/` y llamadas en `frontend/src/services/`.)

## Fase 10: Integración y cierre

### INT-01 Integración y recorrido completo
- **Descripción:** `VITE_API_URL`, CORS correcto, manejo global de 401 (volver al login) y 403 (permiso denegado) y recorrido de punta a punta.
- **Archivos:** `frontend/.env.example`, `frontend/src/services/api.js`, `backend/src/app.js`.
- **Depende de:** las cuatro tareas FE-02.
- **Terminada cuando:** el recorrido completo (solicitud, aprobación, entrega, devolución) funciona desde el navegador.
- **Pruebas:** recorrido manual completo y revisión de errores en consola.

### TEST-02 Colección de Postman
- **Descripción:** exportar la colección con todos los endpoints a `Evidencias/LabControl_Postman_Collection.json`.
- **Depende de:** INT-01.
- **Terminada cuando:** el archivo se importa y corre en Postman.
- **Pruebas:** importar y correr pruebas de humo.

### DOC-01 Manual de instalación y verificación final
- **Descripción:** `README.md` con requisitos, configuración de XAMPP en el puerto 3307, `.env`, migraciones, seed, cómo levantar backend y frontend, cuentas de prueba y cómo correr las pruebas. Verificación final de todo el sistema.
- **Archivos:** `README.md`.
- **Depende de:** TEST-02.
- **Terminada cuando:** las instrucciones funcionan siguiéndolas desde cero.
- **Pruebas:** repetir la instalación siguiendo solo el README.

## Orden de ejecución

CONF-01, CONF-02, DB-01, BACK-01, DB-02, TEST-ENV-01, DB-SEED-01, AUTH-01, AUTH-02, USER-01, USER-02, INV-01, INV-02, LOAN-01, LOAN-02, DELIV-01, DELIV-02, REP-01, TEST-01, FE-01, FE-02-ALUMNO, FE-02-DOCENTE, FE-02-ENCARGADO, FE-02-ADMIN, INT-01, TEST-02, DOC-01.

Commit sugerido al terminar cada módulo (autenticación y usuarios, inventario, préstamos, entregas, reportes, frontend, pruebas y documentación).

## Historial de correcciones
- Se agregó la tarea de arranque del backend (BACK-01) y la de datos iniciales (DB-SEED-01).
- Se corrigió el modelo: estado por unidad en recursos con serie, stock disponible, dañado y en mantenimiento en recursos por cantidad, y tabla `audit_logs` para el historial.
- Se agregó el listado de docentes (USER-02), la validación de disponibilidad en LOAN-01 y la gestión de estados de recursos (INV-02).
- Se dividió el frontend por rol y se agregó la tarea de integración.
- Jest se configuró al inicio y las pruebas del backend ya no dependen del frontend.
- Se agregó la exportación de Postman y la regla de informes por tarea.
- Ajustes propios del equipo: servicio de auditoría compartido desde INV-01, actualización condicional del stock en la entrega, cantidad en las transiciones de recursos por cantidad y tarea DOC-01 para el manual de instalación.