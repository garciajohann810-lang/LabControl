# LabControl

Sistema web para administrar el inventario de los laboratorios universitarios y controlar el préstamo de laptops, proyectores, cables, herramientas y otros recursos: solicitud del alumno, autorización del docente, entrega y devolución en ventanilla, registro de daños e historial de movimientos.

Proyecto final de Ingeniería en Sistemas Computacionales, desarrollado con el agente **Cline** en Visual Studio Code bajo supervisión del alumno. La documentación de cada fase está en [`Evidencias/`](Evidencias/).

## Tecnologías

| Capa | Tecnología |
| :--- | :--- |
| Backend | Node.js, Express 5.3.0, Prisma 6.19.3, Zod 4.6.7, JWT (jsonwebtoken 9.0.3), bcryptjs 3.0.3 |
| Base de datos | MySQL / MariaDB de XAMPP (puerto **3307**) |
| Frontend | React 19.3.1, Vite 8.4.2, React Router 7.18.7, Tailwind CSS 4.3.5, `fetch` nativo |
| Pruebas | Jest 30.5.2, Supertest 7.3.2, colección de Postman |

Arquitectura: backend monolítico modular organizado en capas (rutas, controladores, servicios y repositorios) y frontend SPA separado que consume la API REST.

---

## 1. Requisitos

- **Node.js 22.12 o superior** (Vite 8 pide `^20.19.0 || >=22.12.0`). Se desarrolló con Node 22.20.0 y npm 10.9.3.
- **XAMPP** con MySQL configurado en el puerto **3307**.
- **MySQL Workbench** (opcional, para revisar la base de datos).
- **Git**.
- **Postman** (opcional, para probar la API).

Verifica las versiones:

```powershell
node -v
npm -v
```

---

## 2. Base de datos

1. Abre el panel de XAMPP e inicia **MySQL**. Revisa que esté escuchando en el puerto `3307`.
2. Crea las dos bases de datos (desarrollo y pruebas). Puedes hacerlo en MySQL Workbench o con el cliente de XAMPP:

```sql
CREATE DATABASE IF NOT EXISTS labcontrol_db   CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS labcontrol_test CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Desde PowerShell, con el cliente de XAMPP:

```powershell
C:\xampp\mysql\bin\mysql.exe -h 127.0.0.1 -P 3307 -u root -e "CREATE DATABASE IF NOT EXISTS labcontrol_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci; CREATE DATABASE IF NOT EXISTS labcontrol_test CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
```

Las tablas no se crean a mano: las crea Prisma con la migración del paso 4.

---

## 3. Clonar el repositorio

```powershell
git clone https://github.com/garciajohann810-lang/LabControl.git
cd LabControl
```

---

## 4. Backend

### 4.1 Instalar dependencias

```powershell
cd backend
npm install
```

### 4.2 Variables de entorno

Copia el archivo de ejemplo y edítalo:

```powershell
Copy-Item .env.example .env
```

Contenido de `backend/.env` para XAMPP local (usuario `root` sin contraseña):

```env
DATABASE_URL=mysql://root:@127.0.0.1:3307/labcontrol_db
PORT=4000
JWT_SECRET=cambia_esto_por_una_cadena_larga_y_aleatoria
JWT_EXPIRES_IN=8h
```

| Variable | Para qué sirve |
| :--- | :--- |
| `DATABASE_URL` | Conexión de Prisma a MySQL. Formato `mysql://USUARIO:CONTRASEÑA@HOST:PUERTO/BASE`. |
| `PORT` | Puerto de la API (por defecto `4000`). |
| `JWT_SECRET` | Clave para firmar los tokens. Usa una cadena propia; no la subas a Git. |
| `JWT_EXPIRES_IN` | Duración de la sesión (`8h`). |

> `.env` y `.env.test` están en `.gitignore`. Solo se suben los archivos `.env.example`.

### 4.3 Crear las tablas y cargar datos de prueba

```powershell
npx prisma migrate deploy
npx prisma db seed
```

- `migrate deploy` aplica la migración `prisma/migrations/20261208064217_init` y crea las tablas `users`, `resources`, `serial_units`, `loans`, `loan_items`, `incidents` y `audit_logs`.
- `db seed` ejecuta `prisma/seed.js`: crea 6 usuarios (uno por rol, dos docentes y dos alumnos) y 4 recursos (2 laptops/proyectores con número de serie y 2 por cantidad). El seed se puede repetir sin duplicar datos.

> Si vas a modificar `schema.prisma`, usa `npx prisma migrate dev --name <nombre>` en lugar de `migrate deploy`.

### 4.4 Ejecutar la API

```powershell
npm run dev
```

Debe aparecer `Servidor backend corriendo en el puerto 4000`. Comprueba la conexión abriendo en el navegador:

```
http://localhost:4000/api/health
```

Respuesta esperada: `"status": "OK"` y `"database": "Conectado"`.

| Script | Comando |
| :--- | :--- |
| `npm run dev` | Inicia la API con nodemon (se reinicia al guardar cambios). |
| `npm start` | Inicia la API con Node, sin recarga automática. |
| `npm test` | Ejecuta las pruebas automatizadas (ver sección 7). |

---

## 5. Frontend

En **otra terminal** (deja el backend corriendo):

```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

Contenido de `frontend/.env`:

```env
VITE_API_URL=http://localhost:4000/api
```

Si no existe `frontend/.env`, la aplicación usa `http://localhost:4000/api` por defecto.

Abre en el navegador:

```
http://localhost:5173
```

| Script | Comando |
| :--- | :--- |
| `npm run dev` | Servidor de desarrollo de Vite (puerto 5173). |
| `npm run build` | Compila la versión de producción en `frontend/dist/`. |
| `npm run preview` | Sirve la versión compilada para revisarla. |

---

## 6. Usuarios de prueba

Creados por `npx prisma db seed`. **Solo para desarrollo local.** Contraseña de todos: `LabControl2026*`

| Rol | Nombre | Correo |
| :--- | :--- | :--- |
| Administrador | Administrador General | `admin@labcontrol.com` |
| Encargado | Encargado de Laboratorio | `encargado@labcontrol.com` |
| Docente | Docente Juan Pérez | `juan.perez@labcontrol.com` |
| Docente | Docente María López | `maria.lopez@labcontrol.com` |
| Alumno | Alumno Carlos Gómez | `carlos.gomez@labcontrol.com` |
| Alumno | Alumno Ana Torres | `ana.torres@labcontrol.com` |

El registro público (`/register`) siempre crea cuentas de **Alumno**. Solo el Administrador puede crear usuarios con otros roles o cambiarlos.

---

## 7. Flujo de uso por rol

Al iniciar sesión, cada usuario entra a su panel según su rol.

1. **Alumno** (`/alumno`): consulta el catálogo con la disponibilidad real, crea una solicitud eligiendo recurso, cantidad, docente responsable y fecha y hora acordada, y ve o cancela sus solicitudes pendientes. Máximo 2 préstamos activos o pendientes.
2. **Docente** (`/docente`): ve solo las solicitudes dirigidas a él y las aprueba o rechaza.
3. **Encargado** (`/encargado`): entrega las solicitudes aprobadas (eligiendo la unidad por número de serie cuando aplica), recibe devoluciones con o sin daño (genera una incidencia), consulta incidencias y mueve recursos entre Dañado, Mantenimiento y Disponible.
4. **Administrador** (`/admin`): gestiona usuarios y roles, da de alta y baja recursos de inventario (por serie o por cantidad) y consulta reportes e historial.

**Recorrido completo para probar:** alumno crea solicitud → docente la aprueba → encargado la entrega → encargado registra la devolución (con daño si quieres ver una incidencia) → administrador revisa el historial en reportes.

**Reglas de negocio principales:**

| Regla | Descripción |
| :--- | :--- |
| RN-01 | La solicitud debe indicar un docente activo. |
| RN-02 | Solo se entregan solicitudes en estado `APROBADA`. |
| RN-03 | Máximo 2 préstamos activos o pendientes por alumno. |
| RN-04 | Si pasan más de 60 minutos de la hora acordada sin entrega, la solicitud pasa a `VENCIDA`. |
| RN-05 | Solo se presta lo que está disponible (no dañado, en mantenimiento ni de baja). |

---

## 8. Pruebas

### 8.1 Pruebas automatizadas (Jest + Supertest)

Las pruebas usan la base `labcontrol_test` para no tocar los datos de desarrollo. Necesitan un archivo `backend/.env.test`:

```env
DATABASE_URL=mysql://root:@127.0.0.1:3307/labcontrol_test
PORT=4001
JWT_SECRET=clave_solo_para_pruebas
JWT_EXPIRES_IN=8h
```

Prepara la base de pruebas **una sola vez** (desde `backend/`, en PowerShell):

```powershell
$env:DATABASE_URL="mysql://root:@127.0.0.1:3307/labcontrol_test"
npx prisma migrate deploy
npx prisma db seed
Remove-Item Env:DATABASE_URL
```

Ejecuta las pruebas:

```powershell
npm test
```

Hay 6 archivos de prueba en `backend/tests/` (`health`, `auth_users`, `inventory_loans`, `deliveries`, `returns` y `reports`). Cubren registro y login, permisos por rol (401 y 403), inventario, solicitudes, las reglas RN-01 a RN-05, la entrega atómica, las devoluciones con incidencias y los reportes por rol.

### 8.2 Colección de Postman

1. En Postman, **Import** → `Evidencias/LabControl_Postman_Collection.json`.
2. Con el backend corriendo, ejecuta una petición de la carpeta **01. Auth**. El token se guarda solo en la variable `token` de la colección.
3. Ejecuta las demás peticiones. Cada carpeta indica con qué rol hay que iniciar sesión.

---

## 9. Endpoints de la API

Base: `http://localhost:4000/api`. Todas las rutas, salvo `auth` y `health`, requieren el encabezado `Authorization: Bearer <token>`.

| Método | Ruta | Rol |
| :--- | :--- | :--- |
| GET | `/health` | Público |
| POST | `/auth/register` | Público (crea Alumno) |
| POST | `/auth/login` | Público |
| GET | `/users/teachers` | Cualquier usuario autenticado |
| GET / POST | `/users` | Administrador |
| PUT | `/users/:id` | Administrador |
| GET | `/inventory`, `/inventory/:id` | Cualquier usuario autenticado |
| POST | `/inventory` | Administrador |
| PUT / DELETE | `/inventory/:id` | Administrador (DELETE es baja lógica) |
| PATCH | `/inventory/:id/status` | Encargado, Administrador |
| POST | `/loans` | Alumno, Administrador |
| GET | `/loans`, `/loans/:id` | Cualquier usuario autenticado (filtrado por rol) |
| PATCH | `/loans/:id/cancel` | Alumno, Administrador |
| PATCH | `/loans/:id/resolve` | Docente, Administrador (`action`: `APROBAR` o `RECHAZAR`) |
| POST | `/loans/:id/deliver` | Encargado, Administrador |
| POST | `/loans/:id/return` | Encargado, Administrador |
| GET | `/incidents`, `/incidents/:id` | Encargado, Administrador |
| GET | `/reports` | Cualquier usuario autenticado (alcance según el rol) |

---

## 10. Estructura del proyecto

```text
LabControl/
├── .clinerules                 # Reglas permanentes para el agente Cline
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma       # Modelo de datos
│   │   ├── migrations/         # Migraciones de MySQL
│   │   └── seed.js             # Usuarios y recursos de prueba
│   ├── src/
│   │   ├── app.js              # Express, CORS, rutas y /api/health
│   │   ├── server.js           # Arranque del servidor
│   │   ├── config/prisma.js    # Cliente único de Prisma
│   │   ├── middleware/         # Autenticación JWT, roles y errores
│   │   ├── shared/             # Servicio de auditoría
│   │   └── modules/            # auth, users, inventory, loans, incidents, reports
│   │                           # (routes, controller, service, repository, validation)
│   ├── tests/                  # Pruebas Jest + Supertest
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── pages/              # Login, Register y paneles por rol
│   │   ├── components/         # Navbar, ProtectedRoute y paneles reutilizables
│   │   ├── context/            # AuthContext (sesión y token)
│   │   └── services/api.js     # Cliente fetch hacia la API
│   ├── .env.example
│   └── package.json
├── Evidencias/                 # Documentos de las 8 fases e informes de tareas
└── README.md
```

---

## 11. Problemas comunes

| Problema | Solución |
| :--- | :--- |
| `Can't reach database server at 127.0.0.1:3307` | MySQL no está iniciado en XAMPP o usa otro puerto. Revisa el panel de XAMPP y `DATABASE_URL`. |
| `Unknown database 'labcontrol_db'` | Falta crear la base (paso 2). |
| El frontend muestra "Error de conexión con el servidor" | El backend no está corriendo o `VITE_API_URL` apunta a otro puerto. |
| Las pruebas fallan al iniciar sesión | La base `labcontrol_test` no tiene la migración o el seed (sección 8.1). |
| `npm run dev` del frontend falla por la versión de Node | Actualiza Node a 22.12 o superior. |

---

## 12. Documentación del proyecto

| Entregable | Archivo |
| :--- | :--- |
| Interacciones con Cline | [`Evidencias/INTERACCIONES_CLINE.md`](Evidencias/INTERACCIONES_CLINE.md) |
| Matriz de actores | [`Evidencias/matriz_actores.md`](Evidencias/matriz_actores.md) |
| Análisis del problema | [`Evidencias/ANALISIS_PROBLEMA.md`](Evidencias/ANALISIS_PROBLEMA.md) |
| Arquitectura | [`Evidencias/PROPUESTA_ARQUITECTURA.md`](Evidencias/PROPUESTA_ARQUITECTURA.md) |
| Stack tecnológico | [`Evidencias/PROPUESTA_STACK.md`](Evidencias/PROPUESTA_STACK.md) |
| Plan de actuación | [`Evidencias/PLAN_DESARROLLO.md`](Evidencias/PLAN_DESARROLLO.md) |
| Informes de ejecución | `Evidencias/INFORME_TAREA_*.md` |
| Colección de Postman | [`Evidencias/LabControl_Postman_Collection.json`](Evidencias/LabControl_Postman_Collection.json) |
