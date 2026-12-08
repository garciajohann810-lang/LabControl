# Propuesta de Stack Tecnológico — LabControl

Basada en `Evidencias/PROPUESTA_ARQUITECTURA.md`: backend monolítico modular en capas con frontend separado que consume una API REST.

Restricciones: un solo desarrollador, tiempo limitado, ejecución en local y MySQL en XAMPP (host `127.0.0.1`, puerto `3307`, usuario `root` sin contraseña, base `labcontrol_db`, administrada con MySQL Workbench).

## 1. Evaluación de tecnologías

### Backend: Node.js con Express
- **Función:** servidor HTTP, rutas de la API REST, middlewares y orquestación de la lógica de negocio por módulos.
- **Ventajas:** ligero, rápido de configurar, flexible para organizar carpetas por módulo y con curva de aprendizaje baja (ya trabajo con JavaScript).
- **Desventajas:** al ser minimalista, las capas (controlador, servicio, repositorio) las definimos nosotros.
- **Justificación:** para un monolito modular individual con tiempo limitado, da el mejor equilibrio entre velocidad y control.
- **Descartados:** *NestJS* (demasiado boilerplate y curva de aprendizaje) y *Spring Boot* (arranque y consumo de memoria mayores, más código para lo mismo).

### Persistencia y ORM: MySQL con Prisma
- **Función:** Prisma define el esquema (`schema.prisma`), gestiona migraciones y ejecuta consultas y transacciones hacia MySQL.
- **Ventajas:** cliente tipado, migraciones versionadas, transacciones atómicas con `$transaction` (descontar stock y registrar el préstamo en una sola operación) y configuración sencilla del puerto 3307 mediante `DATABASE_URL`.
- **Desventajas:** para reportes muy complejos puede requerir SQL directo (`$queryRaw`).
- **Justificación:** encaja con Node.js y resuelve las transacciones que exige la arquitectura.
- **Descartado:** *Spring Data JPA*, porque no usamos Spring Boot.

Conexión (archivo `.env` del backend, que no se sube a GitHub):

```env
DATABASE_URL="mysql://root:@127.0.0.1:3307/labcontrol_db"
```

### Frontend: React con Vite y Tailwind CSS
- **Función:** SPA que consume la API REST, con rutas protegidas por rol y formularios dinámicos.
- **Ventajas:** componentes reutilizables para tablas, formularios y paneles; Vite da un servidor de desarrollo rápido; Tailwind permite una interfaz limpia y responsiva.
- **Desventajas:** hay que configurar el enrutamiento (`react-router-dom`) y el estado de sesión (Context).
- **Descartados:** *Vue* (buena opción, pero React tiene más ejemplos de paneles administrativos) y *HTML/CSS/JS puro* (más código repetitivo y manejo manual del estado de sesión).

### Seguridad: JWT y bcryptjs
- **Función:** `jsonwebtoken` para sesiones sin estado y `bcryptjs` para guardar contraseñas con hash y salt.
- **Ventajas:** estándar para API REST con SPA, permite validar los roles `ROLE_ALUMNO`, `ROLE_DOCENTE`, `ROLE_ENCARGADO` y `ROLE_ADMIN` en middleware y en rutas del frontend.
- **Desventajas:** un token no se puede revocar de inmediato, por eso se usa expiración corta (por ejemplo 8 horas).

### Pruebas: Postman y Jest con Supertest
- **Postman:** colección de pruebas de la API (login, solicitud, aprobación, entrega y devolución).
- **Jest y Supertest:** pruebas automatizadas solo de la lógica crítica (por ejemplo, el límite de 2 préstamos activos y la vigencia de 1 hora).
- **Desventaja:** más pruebas implican más tiempo, por eso se limitan a las reglas de negocio importantes.

### Infraestructura: sin Docker
No se justifica. El proyecto corre en local y MySQL ya funciona en XAMPP. Docker agregaría redes, volúmenes y Compose sin resolver ningún problema real. Kubernetes tampoco aplica.

## 2. Stack final

| Capa | Tecnología | Alternativa descartada | Justificación |
| :--- | :--- | :--- | :--- |
| Backend | Node.js con Express | NestJS, Spring Boot | Ligero y rápido para un desarrollador |
| Base de datos | MySQL en XAMPP (puerto 3307) | PostgreSQL, MongoDB | Ya está instalada y configurada |
| ORM | Prisma | Spring Data JPA | Tipado, migraciones y transacciones simples |
| Frontend | React con Vite y Tailwind CSS | Vue, HTML puro | Componentes reutilizables y SPA moderna |
| Seguridad | JWT y bcryptjs | Cookies de sesión, OAuth | Estándar sin estado para API y SPA |
| Pruebas | Postman y Jest con Supertest | Cypress, Selenium | Cubren API y lógica de negocio crítica |
| Infraestructura | Node y XAMPP locales | Docker, Kubernetes | Evita complejidad innecesaria |

## 3. Integración
1. MySQL corre en XAMPP (puerto 3307) con la base `labcontrol_db`.
2. Prisma se conecta con `DATABASE_URL` y administra las migraciones.
3. Express levanta la API (por ejemplo en el puerto 4000), con módulos `auth`, `users`, `inventory`, `loans`, `incidents` y `reports`, y middleware de JWT y roles.
4. React con Vite (por ejemplo en el puerto 5173) consume la API y guarda el token para proteger rutas según el rol.

## 4. Estructura de carpetas según el stack

```text
LabControl/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── migrations/
│   ├── src/
│   │   ├── config/
│   │   ├── middleware/        (autenticación, roles, manejo de errores)
│   │   ├── modules/
│   │   │   ├── auth/          (controller, service, repository, routes)
│   │   │   ├── users/
│   │   │   ├── inventory/
│   │   │   ├── loans/
│   │   │   ├── incidents/
│   │   │   └── reports/
│   │   ├── app.js
│   │   └── server.js
│   ├── .env                   (no se sube a GitHub)
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   └── package.json
├── Evidencias/
├── .gitignore                 (node_modules, .env, dist)
└── README.md
```

## 5. Decisiones adicionales (aprobadas por el equipo)
- **Lenguaje:** JavaScript, no TypeScript, para reducir complejidad.
- **Versiones:** antes de instalar Prisma y las demás dependencias se confirma la versión vigente en su documentación oficial y se fija en `package.json`, porque las versiones recientes de Prisma cambiaron la forma de configurar la conexión.
- **Dependencias mínimas:** solo se instalan las necesarias (Express, Prisma, jsonwebtoken, bcryptjs, cors, dotenv, una librería de validación, Jest y Supertest en el backend; React, react-router-dom y Tailwind en el frontend).
- **Pruebas:** las pruebas automatizadas usan una base separada (`labcontrol_test`) para no afectar los datos de desarrollo.
- **Modelo de datos:** debe distinguir recursos con número de serie y recursos por cantidad, y respetar los estados definidos en el análisis. El fragmento de ejemplo con una sola tabla `equipment` y un campo `stock` es solo ilustrativo y se rediseña en el plan de desarrollo.
- **Credenciales:** viven solo en `.env`; en el repositorio solo se sube `.env.example` sin datos reales.

## Historial de correcciones
- Se fijó JavaScript como lenguaje y se limitó el conjunto de dependencias.
- Se agregó la regla de verificar y fijar versiones (especialmente Prisma) en documentación oficial.
- Se agregó una base separada para pruebas automatizadas.
- Se aclaró que el ejemplo de transacción de Cline es ilustrativo y el modelo de datos real se diseña en la Fase 5.