# Informe de Tarea: FE-01 Base del frontend

## 1. Identificación de la Tarea
- **ID de Tarea:** FE-01
- **Fase:** Fase 9 (Frontend)
- **Fecha:** 8 de diciembre de 2026.

## 2. Descripción de los Trabajos Realizados
- **Configuración del Proyecto:** Creación de la SPA en JavaScript con Vite (`8.4.2`), React (`19.3.1`), React Router DOM (`7.18.7`) y Tailwind CSS (`4.3.5` con `@tailwindcss/vite` y `@import "tailwindcss";`). Se configuró `"type": "module"` y los scripts de ejecución (`dev`, `build`, `preview`) en `package.json`. Uso estricto de versiones fijas sin `^` ni `~`.
- **Cliente HTTP (`api.js`):** Implementación personalizada utilizando la API nativa `fetch` conectada a `VITE_API_URL` (por defecto `http://localhost:4000/api`), inyección automática del token JWT como Bearer Token y interceptor para manejo de errores `401` (limpieza de sesión y redirección a login).
- **Contexto de Autenticación (`AuthContext.jsx`):** Proveedor global para login, registro y almacenamiento de sesión en `localStorage`.
- **Rutas Protegidas (`ProtectedRoute.jsx`):** Restricción de acceso por rol (`ROLE_ALUMNO`, `ROLE_DOCENTE`, etc.) y manejo de pantallas de acceso denegado (`403`).
- **Pantallas Base:** `Login.jsx`, `Register.jsx`, `Navbar.jsx`, y `NotFound.jsx`.

## 3. Resultados y Verificación
- **Ejecución y Compilación:** Servidor de desarrollo validado con `npm run dev` sin errores y compilación de producción con `npm run build` exitosa.
