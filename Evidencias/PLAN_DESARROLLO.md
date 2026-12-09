# Plan de Desarrollo — LabControl

Basado en `ANALISIS_PROBLEMA.md`, `matriz_actores.md`, `PROPUESTA_ARQUITECTURA.md` y `PROPUESTA_STACK.md`.

**Base de datos:** MySQL en XAMPP, `127.0.0.1:3307`, usuario `root` sin contraseña, bases `labcontrol_db` (desarrollo) y `labcontrol_test` (pruebas). Las credenciales viven solo en `.env`; en el repositorio solo se sube `.env.example`.

**Reglas de trabajo (GOV-01):** una tarea a la vez, sin avanzar sin autorización. Cada tarea termina con un informe en `Evidencias/INFORME_TAREA_<id>.md`. Antes de instalar dependencias se verifica la versión vigente en su documentación oficial (sobre todo Prisma). Las rutas se escriben relativas a la raíz de `LabControl`.

## Fase 1: Configuración y arranque del backend

### CONF-01 Estructura inicial
- **Descripción:** crear `backend/` y `frontend/`, `.gitignore` (node_modules, .env, dist, build) y actualizar `README.md`.
- **Archivos:** `.gitignore`, `README.md`.
- **Depende de:** ninguna.
- **Resultado:** carpetas listas para código.
- **Terminada cuando:** la estructura existe y `git status` no muestra archivos sensibles.
- **Pruebas:** crear un `.env` de prueba y verificar que Git lo ignora.

### CONF-02 Variables de entorno y conexión
- **Descripción:** crear `.env.example` (backend y frontend) y `.env` del backend con `DATABASE_URL` hacia `127.0.0.1:3307/labcontrol_db`. Crear las bases `labcontrol_db` y `labcontrol_test` si no existen.
- **Archivos:** `backend/.env.example`, `backend/.env`, `frontend/.env.example`.
- **Depende de:** CONF-01.
- **Resultado:** configuración local lista.
- **Terminada cuando:** `.env.example` no tiene datos reales y `.env` tiene la conexión correcta.
- **Pruebas:** conexión a MySQL en el puerto 3307 con un script o con Workbench.

### DB-01 Versiones y dependencias del backend
- **Descripción:** consultar la documentación oficial, fijar versiones e inicializar `package.json` (express, dotenv, cors, jsonwebtoken, bcryptjs, prisma, @prisma/client, una librería de validación, jest, supertest).
- **Archivos:** `backend/package.json`.
- **Depende de:** CONF-02.
- **Resultado:** dependencias instaladas y fijadas.
- **Terminada cuando:** `npm install` termina sin conflictos.
- **Pruebas:** `npm install` y `npm ls`.

### BACK-01 Arranque del backend
- **Descripción:** Express base, singleton de Prisma, carga de `.env`, CORS, manejador global de errores y `GET /api/health`.
- **Archivos:** `backend/src/app.js`, `server.js`, `config/prisma.js`, `middleware/error.middleware.js`.
- **Depende de:** DB-01.
- **Resultado:** servidor corriendo y respondiendo.
- **Terminada cuando:** `/api/health` responde 200 con conexión activa a MySQL.
- **Pruebas:** GET a `/api/health` con curl o Postman.

## Fase 2: Base de datos, pruebas y datos iniciales

### DB-02 Esquema Prisma
- **Descripción:** modelar:
  - `users` (nombre, email, password_hash, rol `ROLE_ADMIN`, `ROLE_ENCARGADO`, `ROLE_DOCENTE`, `ROLE_ALUMNO`, activo).
  - `resources` (nombre, categoría, descripción, tipo `SERIALIZADO` o `CANTIDAD`, activo). Para tipo cantidad: `stock_total`, `stock_disponible`, `stock_danado`, `stock_mantenimiento`.
  - `serial_units` (resource_id, serial_number, estado por unidad: `DISPONIBLE`, `PRESTADO`, `DANADO`, `EN_MANTENIMIENTO`, `DE_BAJA`).
  - `loans` (student_id, teacher_id, estado `PENDIENTE`, `APROBADA`, `RECHAZADA`, `ENTREGADA`, `DEVUELTA`, `VENCIDA`, `CANCELADA`, fecha_solicitud, fecha_acordada, fecha_entrega, fecha_devolucion).
  - `loan_items` (loan_id, resource_id, cantidad, serial_unit_id opcional que asigna el Encargado al entregar).
  - `incidents` (loan_id, resource_id, serial_unit_id, cantidad, descripción, reportado_por, fecha).
  - `audit_logs` (user_id, acción, tipo de entidad, id de entidad, estado anterior, estado nuevo, fecha).
  - Manejo de daños en recursos por cantidad: el Encargado mueve unidades de `stock_disponible` a `stock_danado`; luego a `stock_mantenimiento`, de vuelta a `stock_disponible` o de baja (reduce `stock_total`). Los recursos serializados llevan el estado solo por unidad.
- **Archivos:** `backend/prisma/schema.prisma`.
- **Depende de:** BACK-01.
- **Resultado:** modelo fiel al análisis y a la matriz.
- **Terminada cuando:** `npx prisma validate` sin errores y migración inicial aplicada en `labcontrol_db` y `labcontrol_test`.
- **Pruebas:** revisar tablas, columnas y llaves foráneas en Workbench.

### TEST-ENV-01 Entorno de pruebas
- **Descripción:** configurar Jest y Supertest con `.env.test` apuntando a `labcontrol_test`.
- **Archivos:** `backend/.env.test`, `backend/jest.config.js`, scripts de `package.json`.
- **Depende de:** DB-02.
- **Resultado:** pruebas aisladas de los datos de desarrollo.
- **Terminada cuando:** `npm test` corre una prueba de salud contra `labcontrol_test`.
- **Pruebas:** `npm test`.

### DB-SEED-01 Datos iniciales
- **Descripción:** `prisma/seed.js` con un Administrador, un Docente, un Encargado y un Alumno (contraseñas con hash) y recursos de ejemplo (con serie y por cantidad). Las credenciales de uso local se documentan solo en el `README.md`.
- **Archivos:** `backend/prisma/seed.js`, `package.json`, `README.md`.
- **Depende de:** DB-02.
- **Resultado:** base lista para operar.
- **Terminada cuando:** `npx prisma db seed` termina bien y los registros se ven en Workbench.
- **Pruebas:** login en Postman con los 4 roles una vez hecho AUTH-01.

## Fase 3: Autenticación y usuarios

### AUTH-01 Registro y login
- **Descripción:** registro público que crea siempre `ROLE_ALUMNO`; login con bcryptjs y JWT con expiración corta y rol en el payload.
- **Archivos:** `backend/src/modules/auth/` (repository, service, controller, routes).
- **Depende de:** BACK-01, DB-02.
- **Resultado:** `POST /api/auth/register` y `POST /api/auth/login`.
- **Terminada cuando:** contraseñas con hash y registro público solo crea alumnos (aunque se envíe otro rol en el cuerpo).
- **Pruebas:** registro y login correctos e incorrectos; intento de registrarse con rol de administrador.

### AUTH-02 Middleware de JWT y roles
- **Descripción:** `verifyToken` y `authorizeRoles(...)`.
- **Archivos:** `backend/src/middleware/auth.middleware.js`, `role.middleware.js`.
- **Depende de:** AUTH-01.
- **Resultado:** rutas protegidas con 401 sin token y 403 sin permiso.
- **Terminada cuando:** una ruta de prueba responde distinto según el rol.
- **Pruebas:** ruta de administrador con token de alumno debe devolver 403.

### USER-01 CRUD de usuarios (Administrador)
- **Descripción:** alta, edición, baja y cambio de rol por `ROLE_ADMIN`.
- **Archivos:** `backend/src/modules/users/` (repository, service, controller, routes).
- **Depende de:** AUTH-02.
- **Resultado:** gestión completa de usuarios.
- **Terminada cuando:** solo el Administrador accede y puede crear docentes, encargados y administradores.
- **Pruebas:** permisos cruzados con los 4 roles.

### USER-02 Listado de docentes
- **Descripción:** `GET /api/users/teachers`, accesible al Alumno, solo con docentes activos y datos mínimos (id y nombre).
- **Archivos:** archivos de `users`.
- **Depende de:** AUTH-02.
- **Resultado:** el alumno puede elegir docente (RN-01).
- **Terminada cuando:** la respuesta no expone correo ni contraseña.
- **Pruebas:** GET con token de alumno.

## Fase 4: Inventario

### INV-01 CRUD de recursos y auditoría compartida
- **Descripción:** alta, edición, baja lógica y consulta del catálogo de recursos con serie y por cantidad, con disponibilidad. Incluye el servicio compartido de auditoría (`audit.service.js`) que registra en `audit_logs` cada cambio de estado, para que lo usen todos los módulos.
- **Archivos:** `backend/src/modules/inventory/`, `backend/src/shared/audit.service.js`.
- **Depende de:** USER-01.
- **Resultado:** catálogo con disponibilidad; CRUD solo para `ROLE_ADMIN`, consulta para los demás roles.
- **Terminada cuando:** se crean laptops con serie y cables por cantidad y la disponibilidad es correcta.
- **Pruebas:** crear ambos tipos y consultar como cada rol.

### INV-02 Estados de recursos
- **Descripción:** transiciones por unidad o por cantidad (el endpoint recibe la cantidad cuando el recurso es por cantidad): Dañado a En mantenimiento y En mantenimiento a Disponible (Encargado o Administrador); a De baja (solo Administrador, excepto Prestado). Registra cada cambio en `audit_logs`.
- **Archivos:** archivos de `inventory`.
- **Depende de:** INV-01.
- **Resultado:** control de mantenimiento y baja con los permisos de la matriz.
- **Terminada cuando:** el Encargado no puede dar de baja y el Administrador sí.
- **Pruebas:** transiciones válidas e inválidas con roles autorizados y no autorizados.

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
