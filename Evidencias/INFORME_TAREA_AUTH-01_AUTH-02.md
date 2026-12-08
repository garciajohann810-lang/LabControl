# Informe de Tarea: AUTH-01 & AUTH-02 (Autenticación y Registro)

## 1. Qué se hizo
- Se implementó la arquitectura por capas en `backend/src/modules/auth/` (repository, service, controller, routes).
- Se validaron las entradas mediante esquemas Zod (`auth.validation.js`).
- Se configuró el registro público (`POST /api/auth/register`): asigna automáticamente `ROLE_ALUMNO`, ignorando cualquier rol enviado en el cuerpo de la petición. Las contraseñas se almacenan de forma segura utilizando `bcryptjs` con hash.
- Se implementó el inicio de sesión (`POST /api/auth/login`): retorna un token JWT que incluye el rol y los datos del usuario en el payload, con expiración configurada en `JWT_EXPIRES_IN` y secreto desde `.env`.
- Se aplicó la regla de seguridad de login: devuelve exactamente el mismo mensaje de error genérico ('Correo o contraseña incorrectos') tanto si el correo no existe como si la contraseña es incorrecta, y rechaza explícitamente a los usuarios con `active = false`.
- Se crearon los middlewares de autenticación (`authenticate`) y autorización por roles (`authorize`) en `backend/src/middleware/auth.middleware.js`.

## 2. Resultado de las Pruebas
- Se ejecutó la suite completa de pruebas con Jest y Supertest sobre la base de datos de pruebas (`labcontrol_test`).
- Pruebas aprobadas:
  - Registro correcto y verificación de asignación estricta de `ROLE_ALUMNO`.
  - Login correcto con credenciales de los usuarios del seed.
  - Login incorrecto con mensajes idénticos de error.
  - Rechazo de login para usuarios inactivos (`active = false`).
  - Pruebas de permisos (401 sin token, 403 con rol incorrecto, permisos cruzados con los 4 roles).
- `npm test` pasó completo satisfactoriamente (13 pruebas exitosas en total).
