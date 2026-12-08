# Informe de Tarea: DB-SEED-01 (Sembrado de Datos Iniciales)

- **Fecha:** 08/12/2026
- **Módulo:** Base de Datos / Prisma Seed (DB-SEED-01)
- **Estado:** Completado exitosamente

---

## 1. Resumen de la Implementación
1. **Script de Seed (`backend/prisma/seed.js`):** Creado script idempotente utilizando `upsert` y `bcryptjs` para cifrar las contraseñas de prueba (`LabControl2026*`).
2. **Datos Sembrados:**
   - **Usuarios:** 1 Administrador, 1 Encargado, 2 Docentes y 2 Alumnos.
   - **Recursos:** 4 recursos en total (2 con número de serie con sus respectivas unidades físicas y 2 por cantidad con stock inicial).
3. **Configuración en `package.json`:** Agregada la sección `"prisma": { "seed": "node prisma/seed.js" }`.
4. **Ejecución:** Se ejecutó con éxito `npx prisma db seed` contra `labcontrol_db`.
5. **Documentación:** Se incorporó una tabla detallada con los correos y contraseñas de prueba en el archivo `README.md` principal, aclarando que son exclusivamente para desarrollo local.

---

## 2. Credenciales Sembradas (Desarrollo Local)
| Rol | Nombre | Correo Electrónico | Contraseña |
| :--- | :--- | :--- | :--- |
| **Administrador** | Administrador General | `admin@labcontrol.com` | `LabControl2026*` |
| **Encargado** | Encargado de Laboratorio | `encargado@labcontrol.com` | `LabControl2026*` |
| **Docente** | Docente Juan Pérez | `juan.perez@labcontrol.com` | `LabControl2026*` |
| **Docente** | Docente María López | `maria.lopez@labcontrol.com` | `LabControl2026*` |
| **Alumno** | Alumno Carlos Gómez | `carlos.gomez@labcontrol.com` | `LabControl2026*` |
| **Alumno** | Alumno Ana Torres | `ana.torres@labcontrol.com` | `LabControl2026*` |
