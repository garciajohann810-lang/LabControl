# Propuesta de Arquitectura — LabControl

Basada en `Evidencias/ANALISIS_PROBLEMA.md` y `Evidencias/matriz_actores.md`.

Contexto: proyecto individual, tiempo limitado, MySQL en XAMPP (puerto 3307) y ejecución en local.

## 1. Alternativas evaluadas

### Alternativa 1: Monolítica modular
- **Funcionamiento:** una sola aplicación backend dividida en módulos autocontenidos (`auth`, `users`, `inventory`, `loans`, `incidents`, `reports`) que comparten proceso y base de datos.
- **Componentes:** frontend web, middleware de autenticación (JWT y roles), módulos de negocio y capa de acceso a datos con una sola conexión a MySQL.
- **Comunicación:** llamadas directas entre servicios dentro del mismo proceso. El frontend usa HTTP REST con JSON.
- **Ventajas:** desarrollo rápido, un solo proyecto que levantar, transacciones ACID simples (por ejemplo, descontar stock y registrar la entrega en una sola transacción) y depuración sencilla.
- **Desventajas:** un fallo grave puede tumbar toda la aplicación y exige disciplina para no mezclar módulos.
- **Complejidad:** baja a media.
- **Crecimiento:** escalado vertical; los módulos pueden separarse en servicios más adelante.
- **Infraestructura:** un entorno de ejecución del backend y MySQL en XAMPP.

### Alternativa 2: Cliente-servidor por capas
- **Funcionamiento:** frontend desacoplado y backend con API REST organizado en tres capas: controladores, servicios (lógica de negocio) y repositorios (acceso a datos).
- **Componentes:** cliente web, controladores, servicios, repositorios y MySQL.
- **Comunicación:** HTTP REST entre cliente y servidor, llamadas de método entre capas y conexión TCP al puerto 3307 hacia MySQL.
- **Ventajas:** separación clara de responsabilidades, pruebas unitarias por capa y desarrollo independiente de frontend y backend.
- **Desventajas:** más código repetitivo por cada entidad.
- **Complejidad:** media.
- **Crecimiento:** alto; el backend es stateless con JWT y puede escalar horizontalmente.
- **Infraestructura:** servidor del backend, frontend estático y MySQL en XAMPP.

### Alternativa 3: Microservicios
- **Funcionamiento:** servicios autónomos por dominio (`Auth`, `User`, `Inventory`, `Loan`, `Incident`), cada uno con su propia base de datos, detrás de un API Gateway.
- **Componentes:** API Gateway, cinco servicios y bases de datos independientes.
- **Comunicación:** HTTP REST o gRPC entre servicios, o un broker de mensajes (RabbitMQ) para eventos.
- **Ventajas:** aislamiento de fallos y escalado independiente por servicio.
- **Desventajas:** complejidad operativa muy alta, transacciones distribuidas (patrón Saga) y sobredimensionado para un proyecto individual.
- **Complejidad:** alta a muy alta.
- **Crecimiento:** muy alto, pensado para equipos grandes.
- **Infraestructura:** Docker y Docker Compose, varios puertos y bases de datos, y herramientas de monitoreo.

## 2. Decisión final

**Backend monolítico modular organizado internamente en capas (controladores, servicios y repositorios), con un frontend separado que consume una API REST.**

- Cada módulo (`auth`, `users`, `inventory`, `loans`, `incidents`, `reports`) tiene su propio controlador, servicio y repositorio.
- **Controladores:** reciben las peticiones HTTP, validan los datos de entrada y llaman al servicio.
- **Servicios:** contienen las reglas de negocio (límite de 2 préstamos activos, vigencia de 1 hora en la entrega y solicitudes dirigidas al docente correcto).
- **Repositorios:** ejecutan las consultas a MySQL.
- **Seguridad:** JWT con control por rol: `ROLE_ALUMNO`, `ROLE_DOCENTE`, `ROLE_ENCARGADO` y `ROLE_ADMIN`.

## 3. Por qué rechazamos microservicios

- **¿Qué servicios independientes necesitaríamos?** Auth, Users, Inventory, Loan e Incident.
- **¿Qué datos administraría cada uno?** Cada servicio necesitaría su propia base o esquema (`db_auth`, `db_users`, `db_inventory`, `db_loans`, `db_incidents`).
- **¿Cómo se comunicarían?** Por HTTP REST o gRPC, o con un broker de mensajes. Por ejemplo, `Loan` avisaría a `Inventory` que un equipo fue entregado para marcarlo como Prestado.
- **¿Qué pasa si uno falla?** Si Inventory no responde, Loan no puede verificar disponibilidad ni descontar stock, y el Encargado no podría registrar entregas (RF-08).
- **¿Necesitamos un API Gateway?** Sí, como punto único de entrada, enrutamiento y validación de JWT (por ejemplo Kong o Traefik).
- **¿Vale la pena la complejidad?** No. Con un solo desarrollador y tiempo limitado es sobreingeniería.
- **Factor decisivo, la transacción.** Al registrar una entrega hay que descontar stock (o marcar el equipo como Prestado) y guardar el préstamo en una sola operación atómica. Con bases separadas habría que implementar transacciones distribuidas con el patrón Saga, que es complejo, propenso a errores y poco viable en este proyecto.

## 4. Diagrama de arquitectura

```mermaid
graph TD
    subgraph Frontend ["Frontend"]
        UI["Aplicación web SPA"]
    end

    subgraph Backend ["Backend: monolito modular en capas"]
        subgraph Controladores ["Capa de controladores (API REST)"]
            MW["Middleware JWT y roles<br>ALUMNO, DOCENTE, ENCARGADO, ADMIN"]
            C_Auth["Auth"]
            C_User["Users"]
            C_Inv["Inventory"]
            C_Loan["Loans"]
            C_Inc["Incidents"]
            C_Rep["Reports"]
        end
        subgraph Servicios ["Capa de servicios (reglas de negocio)"]
            S_Auth["Auth"]
            S_User["Users"]
            S_Inv["Inventory"]
            S_Loan["Loans"]
            S_Inc["Incidents"]
            S_Rep["Reports"]
        end
        subgraph Repositorios ["Capa de repositorios (acceso a datos)"]
            R_Auth["Auth"]
            R_User["Users"]
            R_Inv["Inventory"]
            R_Loan["Loans"]
            R_Inc["Incidents"]
            R_Rep["Reports"]
        end
    end

    subgraph Database ["Base de datos"]
        MySQL[("MySQL XAMPP<br>Puerto 3307")]
    end

    UI -->|"HTTP REST con Bearer JWT"| MW
    MW --> C_Auth
    MW --> C_User
    MW --> C_Inv
    MW --> C_Loan
    MW --> C_Inc
    MW --> C_Rep

    C_Auth --> S_Auth --> R_Auth
    C_User --> S_User --> R_User
    C_Inv --> S_Inv --> R_Inv
    C_Loan --> S_Loan --> R_Loan
    C_Inc --> S_Inc --> R_Inc
    C_Rep --> S_Rep --> R_Rep

    R_Auth -->|"SQL"| MySQL
    R_User -->|"SQL"| MySQL
    R_Inv -->|"SQL"| MySQL
    R_Loan -->|"SQL"| MySQL
    R_Inc -->|"SQL"| MySQL
    R_Rep -->|"SQL"| MySQL
```

## 5. Estructura de carpetas propuesta

Es tentativa: los nombres de archivo y el framework se confirman en la Fase 4 (stack tecnológico).

```text
LabControl/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── middleware/
│   │   ├── modules/
│   │   │   ├── auth/        (controller, service, repository)
│   │   │   ├── users/
│   │   │   ├── inventory/
│   │   │   ├── loans/
│   │   │   ├── incidents/
│   │   │   └── reports/
│   │   ├── app
│   │   └── server
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── public/
│   └── src/
│       ├── components/
│       ├── context/
│       ├── pages/
│       └── services/
└── Evidencias/
```

## Historial de correcciones
- Se dejó una sola decisión: monolito modular con capas internas y frontend separado.
- Se agregó la justificación del rechazo de microservicios (servicios, datos, comunicación, fallos, API Gateway, complejidad y transacciones).
- Se corrigió el diagrama Mermaid (etiquetas entre comillas, capa de repositorios por módulo y módulo de reportes).
- Se corrigió el nombre del rol `ROLE_ALUMNO`.
- La estructura de carpetas se marcó como tentativa hasta definir el stack.