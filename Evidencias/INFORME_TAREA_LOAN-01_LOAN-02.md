# INFORME DE TAREA: LOAN-01 y LOAN-02 (Módulo de Préstamos y Solicitudes)

- **Fecha:** 08/12/2026
- **Módulo:** Préstamos / Solicitudes y Resolución (LOAN-01, LOAN-02)
- **Estado:** Completado exitosamente

## 1. Resumen de la Implementación
1. **Módulo Loans (`backend/src/modules/loans/`):**
   - **Arquitectura y Validación:** Implementado bajo capas (repository, service, controller, routes) y validación estricta con Zod (`loan.validation.js`), reutilizando los middlewares `authenticate` y `authorize`.
   - **LOAN-01 Creación de Solicitudes:**
     - El alumno elige un docente válido y activo (Validación de **RN-01**).
     - Validación estricta del límite de máximo 2 préstamos activos o pendientes por alumno (Validación de **RN-03**).
     - Validación de disponibilidad real del recurso y verificación de que no esté dañado, en mantenimiento o de baja (Validación de **RN-05**).
     - Inclusión del campo `scheduledAt` (hora acordada, validada para ser estrictamente futura).
     - Estado inicial configurado como `PENDIENTE` y registro automático de la transacción en `audit_logs`.
   - **LOAN-02 Cancelación, Aprobación y Rechazo:**
     - El alumno puede cancelar únicamente sus propias solicitudes pendientes (retorna `403` si intenta cancelar solicitudes ajenas o no pendientes).
     - El alumno solo visualiza sus propias solicitudes.
     - El docente aprueba o rechaza únicamente las solicitudes dirigidas a él. Se implementó una validación rigurosa que impide que el docente B resuelva solicitudes dirigidas al docente A (retornando `403` en caso de intento cruzado).
     - Cada transición de estado se audita en `audit_logs`.

## 2. Resultado de las Pruebas
- Se ejecutó la suite automatizada con Jest y Supertest (`npm test`) sobre `labcontrol_test`.
- **Pruebas específicas:**
  - Bloqueo de solicitudes sin docente activo (**RN-01**).
  - Bloqueo de solicitudes con `scheduledAt` en el pasado.
  - Bloqueo al intentar realizar un tercer préstamo cuando el alumno ya cuenta con 2 préstamos activos o pendientes (**RN-03**).
  - Validación de disponibilidad y estado del recurso (**RN-05**).
  - Verificación de seguridad en `LOAN-02`: el docente B recibe código `403` al intentar aprobar o rechazar solicitudes dirigidas al docente A.
  - Cancelación de solicitudes pendientes por parte del alumno.
- **Resultado:** 100% de las pruebas ejecutadas pasaron de forma exitosa.
