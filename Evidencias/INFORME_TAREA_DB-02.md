# Informe de Tarea: DB-02 (Actualización de Esquema y Migraciones)

- **Fecha:** 08/12/2026
- **Módulo:** Base de Datos / Prisma (DB-02 & Migraciones)
- **Estado:** Completado exitosamente

---

## 1. Resumen de la Implementación
Se actualizó el archivo `backend/prisma/schema.prisma` conforme a los requerimientos del plan de desarrollo:
1. **users:** Se agregó el campo `active Boolean @default(true)`.
2. **resources:** Se agregaron los campos `category String? @db.VarChar(100)` y `active Boolean @default(true)`.
3. **loans:** Se agregaron los campos `scheduledAt DateTime` (map `scheduled_at`, obligatorio) y `deliveredAt DateTime?` (map `delivered_at`); se renombró `returnDate` a `returnedAt` (map `returned_at`); se conservó `dueDate` como hora límite de devolución.
4. **incidents:** Se agregó `serialUnitId Int?` con relación a `SerialUnit` (`onDelete: Restrict`, índice) y `quantity Int @default(1)`.
5. **audit_logs:** Se agregaron `previousState String?` y `newState String?` (`@db.VarChar(50)`, mapeados a `previous_state` y `new_state`).
6. **Relaciones inversas:** Se agregó `SerialUnit.incidents` para soportar el vínculo con incidencias.

Se ejecutaron exitosamente:
- `npx prisma validate`: Esquema válido 🚀.
- `npx prisma generate`: Cliente Prisma 6 actualizado.
- `npx prisma migrate dev --name init`: Migración aplicada contra `labcontrol_db`.
- Aplicación de migración contra `labcontrol_test` mediante la URL de pruebas.

---

## 2. Tablas Creadas en la Base de Datos (`labcontrol_db` y `labcontrol_test`)
- `users`
- `resources`
- `serial_units`
- `loans`
- `loan_items`
- `incidents`
- `audit_logs`
- `_prisma_migrations`

