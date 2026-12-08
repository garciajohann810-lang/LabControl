# Informe de Tarea: USER-01 & USER-02 (Gestión de Usuarios y Listado de Docentes)

## 1. Qué se hizo
- Se implementó la arquitectura por capas en `backend/src/modules/users/` (repository, service, controller, routes).
- **USER-01 (Gestión administrativa exclusiva para `ROLE_ADMIN`):**
  - Listado de usuarios (`GET /api/users`): solo accesible por administradores, devolviendo todos los usuarios sin incluir nunca el hash de la contraseña (`passwordHash`).
  - Alta de usuarios (`POST /api/users`): permite al administrador crear usuarios asignando cualquier rol (`ROLE_ADMIN`, `ROLE_ENCARGADO`, `ROLE_DOCENTE`, `ROLE_ALUMNO`).
  - Edición y cambio de rol (`PUT /api/users/:id`): permite modificar datos y rol del usuario.
  - Baja lógica (`PUT /api/users/:id` con `active: false`): desactiva al usuario sin eliminarlo de la base de datos.
  - Reglas de protección personal: se validó que ningún administrador pueda dar de baja ni quitarse el rol de administrador a sí mismo.
- **USER-02 (Listado de docentes activos):**
  - Endpoint `GET /api/users/teachers`: accesible para cualquier usuario autenticado de cualquier rol, retornando exclusivamente los docentes activos (`role = ROLE_DOCENTE`, `active = true`) con únicamente sus campos `id` y `name` (sin exponer correo electrónico ni contraseña).

## 2. Resultado de las Pruebas
- Se integraron las pruebas automatizadas en `backend/tests/auth_users.test.js` utilizando Jest y Supertest sobre `labcontrol_test`.
- Pruebas aprobadas:
  - Listado y creación de usuarios por el administrador.
  - Bloqueo de operaciones administrativas para roles no autorizados (403 Forbidden).
  - Protección contra autodesactivación o cambio propio de rol del administrador.
  - Endpoint `GET /api/users/teachers` validado para los 4 roles del seed, comprobando que no retorna correos ni contraseñas.
- Ejecución de `npm test`: 2 suites de prueba pasadas, 13/13 pruebas exitosas.
