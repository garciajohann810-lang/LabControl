# LabControl

Sistema de gestión y control de inventario, préstamos y devoluciones de laboratorios académicos.

## Estructura del Proyecto

```text
LabControl/
├── backend/          # API REST (Node.js, Express, Prisma)
├── frontend/         # Interfaz de usuario SPA (React, Vite, Tailwind CSS)
└── Evidencias/       # Documentación e informes de desarrollo
```

## Credenciales de Prueba (Desarrollo Local)

Las siguientes credenciales han sido sembradas mediante `npx prisma db seed` y son exclusivamente para fines de desarrollo local y pruebas (contraseña para todas: `LabControl2026*`):

| Rol | Nombre | Correo Electrónico | Contraseña |
| :--- | :--- | :--- | :--- |
| **Administrador** | Administrador General | `admin@labcontrol.com` | `LabControl2026*` |
| **Encargado** | Encargado de Laboratorio | `encargado@labcontrol.com` | `LabControl2026*` |
| **Docente** | Docente Juan Pérez | `juan.perez@labcontrol.com` | `LabControl2026*` |
| **Docente** | Docente María López | `maria.lopez@labcontrol.com` | `LabControl2026*` |
| **Alumno** | Alumno Carlos Gómez | `carlos.gomez@labcontrol.com` | `LabControl2026*` |
| **Alumno** | Alumno Ana Torres | `ana.torres@labcontrol.com` | `LabControl2026*` |

> **Nota:** Estas credenciales e información de acceso son únicamente para entorno de desarrollo local y pruebas funcionales en XAMPP (MySQL).

## Instalación y Ejecución

*(Consultar los archivos en `Evidencias/` para más detalles sobre la arquitectura y fases de desarrollo).*


