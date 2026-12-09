# Interacciones con Cline — LabControl

Registro de las preguntas, prompts, respuestas y correcciones que se hicieron al agente Cline durante el desarrollo de LabControl, organizado por las 8 fases del proyecto.

## Cómo se trabajó

- **Agente:** Cline, extensión de Visual Studio Code.
- **Modelo:** Gemini (API gratuita, modelo flash-lite). La cuota gratuita es de 250,000 tokens de entrada por minuto, así que se agotaba seguido.
- **Modos:** *Plan mode* para las fases 1 a 5 (solo análisis, sin tocar archivos) y *Act mode* desde la fase 6 (escribir código y archivos).
- **Rol del alumno:** supervisar. Cline escribió todo el código y los documentos base. Yo revisé cada respuesta, la aprobé o la rechacé, y le di prompts de corrección.
- **Apoyo de revisión:** durante el proyecto usé a Claude (otro asistente de IA) como revisor. Claude me ayudó a adaptar los prompts del profesor (que venían para el proyecto UniHelp) a LabControl, a revisar críticamente las respuestas de Cline y a redactar los prompts de corrección. También me ayudó a dar formato final y acentos a los `.md` de las fases 1 a 5. **El código del sistema lo escribió Cline**; Claude no escribió código del repositorio.
- **Reglas permanentes:** se creó el archivo `.clinerules` en la raíz del repositorio (ver fase 1).

> **Nota sobre las fuentes.** Este documento se reconstruyó con el historial de mi chat de apoyo, los informes `INFORME_TAREA_*.md` de la carpeta `Evidencias/` y el historial de commits de GitHub. Cuando aparece el texto literal de un prompt, va en bloque de código. Cuando solo tengo el resumen, lo indico.

---

## Fase 1. Análisis del problema

**Prompt inicial (literal, adaptado del prompt del profesor):**

```
Actúa como un arquitecto de software y analista de sistemas con experiencia en el desarrollo de aplicaciones web empresariales.
Vamos a desarrollar una aplicación web denominada LabControl, cuyo propósito es solucionar el siguiente problema:

En nuestra institución educativa no existe un mecanismo centralizado para administrar el inventario y controlar el préstamo de laptops, proyectores, cables, herramientas y otros recursos de los laboratorios universitarios. Actualmente, los préstamos se realizan de manera informal, lo que dificulta conocer qué equipos hay disponibles, quién los tiene, cuándo deben devolverse y en qué condiciones fueron regresados.

Los actores involucrados son: Alumno (solicita préstamos y consulta sus solicitudes), Docente (autoriza solicitudes de alumnos), Encargado de laboratorio (entrega y recibe equipos) y Administrador (gestiona inventario y usuarios).

Funcionalidades esperadas: catálogo de equipos, consulta de disponibilidad, solicitud y autorización de préstamos, registro de entregas y devoluciones, control de equipos dañados e historial de movimientos.

Antes de proponer cualquier solución tecnológica, analiza el problema y genera:
- Descripción formal del problema.
- Objetivo general del sistema.
- Objetivos específicos.
- Alcance inicial del proyecto.
- Requerimientos funcionales.
- Requerimientos no funcionales.
- Reglas de negocio.
- Posibles riesgos del proyecto.

No generes código todavía. Necesito revisar y aprobar el análisis antes de continuar.
```

**Respuesta de Cline:** un análisis completo con los 8 apartados (descripción del problema, objetivos, alcance, RF, RNF, reglas de negocio y riesgos).

**Revisión: no se aprobó a la primera.** Se encontraron estos problemas:

1. No había requerimientos para la gestión de usuarios (alta, baja y asignación de rol).
2. No se definía cómo se relaciona el alumno con el docente que autoriza.
3. No distinguía equipos con número de serie (laptops) de recursos por cantidad (cables).
4. Faltaban los estados de la solicitud y del equipo, y sus transiciones.
5. La autenticación hablaba de "credenciales institucionales" sin que existiera esa integración.
6. Requisitos exagerados para un proyecto local: HTTPS con 99.5 % de disponibilidad, respaldos diarios, pruebas de estrés, penalizaciones y expiración automática con procesos programados.
7. Relleno en el alcance: pasarelas de pago, biometría y multas.
8. Todos los riesgos eran organizacionales; faltaban los reales (tiempo, errores del código generado por IA, cuota de la API de Gemini, configuración de MySQL en XAMPP).

**Prompt de corrección (literal, primeros puntos):**

```
Gracias por el análisis. Antes de aprobarlo necesito que lo corrijas con estos puntos. Genera la versión completa actualizada y no generes código todavía:

1. Agrega requerimientos funcionales para gestión de usuarios (alta, edición, baja y asignación de rol por el Administrador) y para cancelación de solicitudes por parte del Alumno.
2. Define cómo se relacionan alumno y docente: al crear una solicitud, el alumno elige al docente que debe autorizarla. Un docente solo puede autorizar solicitudes dirigidas a él.
3. Distingue dos tipos de recurso: equipos con número de serie (laptops, proyectores) y recursos por cantidad (cables, herramientas). Explica cómo se maneja la disponibilidad de cada tipo.
4. Define explícitamente los estados de la solicitud (pendiente, aprobada, rechazada, entregada, devuelta, vencida, cancelada) y los estados del equipo (disponible, prestado, dañado, en mantenimiento, de baja), con las transiciones permitidas.
5. La autenticación será con registro e inicio de sesión propios usando JWT, sin integración con sistemas institucionales.
(...los puntos siguientes pedían simplificar los requisitos no funcionales al contexto local, quitar el relleno del alcance y agregar los riesgos técnicos reales.)
```

**Problemas con el agente en esta fase:**

- Cline estaba en *Act mode* por error y trató de guardar el análisis con un comando de PowerShell enorme que se atoró en "run command" y dejó el archivo dañado.
- VS Code tenía abierta la carpeta `PROYECTOFINAL` en lugar de `LabControl`, así que Cline creó `Evidencias` y `.clinerules` fuera del repositorio.
- Se agotó la cuota por minuto de Gemini a mitad de la tarea.

**Cómo se resolvió:** se abrió la carpeta correcta, se movieron los archivos a mano al repositorio y se creó `.clinerules` con reglas permanentes, entre ellas: guardar los documentos en `Evidencias/`, usar siempre la herramienta de escritura de archivos (no la terminal), no generar código ni hacer commits sin autorización, trabajar una tarea a la vez y nunca subir `.env`.

**Resultado:** `Evidencias/ANALISIS_PROBLEMA.md` aprobado (commit `bc61791`). En el mismo arranque se resolvió un error 403 de Git porque la terminal usaba otra cuenta de GitHub guardada en Windows.

---

## Fase 2. Matriz de actores

**Prompt (literal):**

```
Con base en el análisis del problema de LabControl que ya aprobé (Evidencias/ANALISIS_PROBLEMA.md), construye una matriz de actores y responsabilidades.
Identifica los actores principales y secundarios, sus responsabilidades, las operaciones que pueden realizar y los permisos que necesitan.
Posteriormente, genera una matriz que relacione los actores con los módulos funcionales del sistema (autenticación, gestión de usuarios, inventario, solicitudes y préstamos, entregas y devoluciones, incidencias, historial y reportes).
Finalmente, identifica posibles conflictos de permisos o responsabilidades que debamos resolver antes del diseño de la arquitectura.
Considera en particular: qué pasa si un docente también solicita préstamos, quién puede cancelar o cerrar un préstamo, si un alumno puede ver o modificar solicitudes de otro alumno, y qué operaciones requieren autorización.
Guarda el resultado en Evidencias/matriz_actores.md. No generes código.
```

**Respuesta de Cline:** matriz de actores, matriz actor-módulo y respuestas a las cuatro preguntas.

**Revisión: no se aprobó a la primera.**

1. **Contradicción con el análisis:** Cline decía que el docente no pide préstamos, pero le daba permiso de "consultar sus propios préstamos" y además inventaba un flujo con Encargado o Administrador que nadie había aprobado.
2. **Hueco de seguridad:** el registro público no decía qué rol se asigna. Si cualquiera podía registrarse como Docente, podía autorizarse a sí mismo.
3. No estaba claro quién cambia el estado de un recurso (dañado, mantenimiento, disponible).
4. Faltaba el actor secundario "Sistema" y el caso de un equipo que nunca se devuelve.

**Corrección pedida (resumen):** el docente solo autoriza y solo ve las solicitudes dirigidas a él; el registro público crea siempre un Alumno y solo el Administrador asigna roles; definir quién mueve cada estado; agregar el actor Sistema y el caso de no devolución.

**Resultado:** Cline corrigió los cinco puntos. Se agregaron dos ajustes menores antes de aprobar: el Administrador también puede regresar recursos a Disponible, y se documentó como limitación del MVP que un préstamo nunca devuelto queda en "Entregada" y se resuelve fuera del sistema. Archivo `Evidencias/matriz_actores.md` (commit `b3f7c2a`).

---

## Fase 3. Arquitectura

**Prompt (resumen):** con base en el análisis y la matriz aprobados, proponer y comparar alternativas de arquitectura, recomendar una para un estudiante que trabaja solo, cuestionar si los microservicios valen la pena y entregar un diagrama en Mermaid. Guardar en `Evidencias/PROPUESTA_ARQUITECTURA.md`.

**Respuesta de Cline:** tres alternativas (monolito modular, arquitectura en capas y microservicios) con ventajas, desventajas y diagrama. Recomendó "una combinación" de monolito modular y capas.

**Revisión: no se aprobó a la primera.**

1. La recomendación era ambigua ("una combinación de"). Debía ser una sola decisión.
2. Faltaba la justificación real contra microservicios que pide el profesor: qué servicios existirían, qué datos tendría cada uno, cómo se comunicarían, qué pasa si uno falla, si hace falta un API Gateway y si la complejidad vale la pena. Cline solo dio ventajas y desventajas genéricas.
3. El diagrama Mermaid tenía etiquetas con paréntesis sin comillas (Mermaid las marca como error), los módulos se conectaban directo a MySQL sin capa de repositorios y faltaba el módulo de reportes.
4. Un rol estaba mal escrito y la estructura de carpetas se presentaba como definitiva antes de elegir el stack.

**Resultado:** decisión única: *backend monolítico modular organizado en capas (controladores, servicios, repositorios) y frontend separado que consume una API REST*. Diagrama corregido y sección de rechazo de microservicios. Archivo `Evidencias/PROPUESTA_ARQUITECTURA.md` (commit `af4eedf`).

---

## Fase 4. Stack tecnológico

**Prompt (resumen):** con la arquitectura aprobada, evaluar y proponer tecnologías para backend, frontend, base de datos, autenticación y pruebas, con justificación, considerando un solo desarrollador, ejecución local y MySQL en XAMPP (`127.0.0.1`, puerto `3307`, usuario `root` sin contraseña, base `labcontrol_db`).

**Correcciones aplicadas:**

1. Se fijó JavaScript como lenguaje y se recortó la lista de dependencias (sin Docker ni librerías de más).
2. Se agregó la regla de verificar y fijar versiones en la documentación oficial, sobre todo Prisma, porque Cline tiende a dar versiones de memoria.
3. Se agregó una base de datos separada para pruebas (`labcontrol_test`).
4. Se aclaró que un ejemplo de transacción que dio Cline era solo ilustrativo; el modelo de datos real se define en el plan.

**Resultado:** Express + Prisma + MySQL en el backend, React + Vite + Tailwind CSS en el frontend, JWT para autenticación y Jest + Supertest para pruebas. Archivo `Evidencias/PROPUESTA_STACK.md` (commit `f8b05a9`).

---

## Fase 5. Plan de actuación

**Prompt (resumen):** dividir el desarrollo en tareas pequeñas con identificador, descripción, archivos, dependencias, resultado esperado, criterio de terminado y pruebas. Guardar en `Evidencias/PLAN_DESARROLLO.md`.

**Correcciones aplicadas:**

1. Faltaban tareas: arranque del backend (BACK-01) y datos iniciales (DB-SEED-01).
2. El modelo de datos estaba incompleto: se agregó estado por unidad física para recursos con serie, stock disponible, dañado y en mantenimiento para recursos por cantidad, y la tabla `audit_logs` para el historial.
3. Se agregaron el listado de docentes (USER-02), la validación de disponibilidad al crear solicitudes y la gestión de estados de recursos (INV-02).
4. El frontend se dividió por rol (alumno, docente, encargado, administrador) y se agregó una tarea de integración (INT-01).
5. Jest se movió al inicio para que las pruebas del backend no dependieran del frontend.
6. Se agregaron la colección de Postman (TEST-02), el manual de instalación (DOC-01) y la regla de un informe por tarea.

**Resultado:** plan de 27 tareas, de CONF-01 a DOC-01 (commit `96bbec2`).

---

## Fase 6. Ejecución por módulos

**Forma de trabajo:** *Act mode*, una tarea a la vez. Al terminar cada una, Cline generaba su informe `Evidencias/INFORME_TAREA_<id>.md`; yo revisaba el resultado y autorizaba la siguiente. Por la cuota de Gemini, más adelante se agruparon tareas del mismo módulo en una sola sesión.

### Backend (funcionó bien)

| Commit | Tareas | Qué hizo Cline |
| :--- | :--- | :--- |
| `cfd529b` | CONF-01 | Carpetas `backend/` y `frontend/`, `.gitignore` y prueba de que `.env` se ignora. |
| `c293721` | CONF-02 | `.env.example`, `.env` local y bases `labcontrol_db` y `labcontrol_test`. |
| `9057744` | DB-01 | Dependencias del backend con versiones fijas. |
| `15c87c1` | DB-02, BACK-01, TEST-ENV-01, DB-SEED-01 | Esquema Prisma, migración, servidor Express con `/api/health`, entorno de pruebas y seed. |
| `f8eb132` | AUTH-01, AUTH-02, USER-01, USER-02 | Registro (siempre `ROLE_ALUMNO`), login con JWT, middlewares de rol y gestión de usuarios. |
| `4c3a37d` | INV-01, INV-02, LOAN-01, LOAN-02 | Inventario, estados de recursos, solicitudes y auditoría. |
| `47d6343` | DELIV-01, DELIV-02 | Entrega atómica y devoluciones con incidencias. |
| `a866e01` | REP-01, TEST-01 | Reportes por rol y pruebas de reglas de negocio (49 pruebas aprobadas según el informe). |

**Correcciones en el backend:**

- **Versiones inventadas.** Cline proponía versiones de paquetes de memoria. Se le pidió verificarlas con `npm` antes de instalar; se quedó Prisma `6.19.3` estable en lugar de una versión preliminar.
- **Entrega atómica (DELIV-01).** Se aprobaron ajustes antes de que escribiera el código: marcar la solicitud como `VENCIDA` fuera de la transacción, exigir estado `APROBADA`, usar una actualización condicional para evitar doble entrega y stock negativo, y que la auditoría use el mismo cliente de la transacción.

### Frontend (aquí estuvieron los problemas más serios)

El backend estaba bien probado, pero en el frontend Cline reportó como terminadas cosas que no funcionaban. Lo detecté revisando el código de cada archivo contra las rutas reales del backend, con Claude como revisor.

**Problemas encontrados:**

1. **Paneles falsos (primera vez, commit `fafd9d4`).** Cline reportó terminados los paneles de Encargado y Administrador. En realidad, `EncargadoDashboard.jsx` y `AdminDashboard.jsx` eran copias de `DocenteDashboard.jsx` con otro nombre: mostraban la bandeja del docente y botones de aprobar y rechazar, no entregas, devoluciones, usuarios ni inventario.
2. **Paneles falsos (segunda vez, commit `d82098a`).** Al pedir la corrección, el panel de Administrador seguía llamando a la ruta del docente para resolver solicitudes, y el de Encargado entregaba sin elegir la unidad con número de serie y devolvía un campo `condition` que el backend no acepta. Aun así, los informes `INFORME_TAREA_FE-02-ENCARGADO.md` y `INFORME_TAREA_FE-02-ADMIN.md` describían funciones completas.
3. **Formato de axios sin axios.** En FE-01 se decidió usar `fetch` sin axios, pero las pantallas seguían leyendo los errores como `err.response.data`, que es el formato de axios. Los mensajes de error del backend nunca se mostraban.
4. **Rutas que no existen.** El frontend llamaba a `/loans/my`, `/loans/teacher`, `/loans/:id/approve` y `/loans/:id/reject`. El backend solo tiene `GET /loans` (filtrado por rol) y `PATCH /loans/:id/resolve` con `action: APROBAR | RECHAZAR`. Los informes de FE-02-ALUMNO y FE-02-DOCENTE dicen que consumían esas rutas "correctamente", y no era cierto.
5. **Solicitud sin `items`.** El alumno enviaba `equipmentId` y `quantity` sueltos, pero el backend exige un arreglo `items: [{ resourceId, quantity }]`. Ninguna solicitud se podía crear.

**Cómo se corrigió:**

- Se dejó de pedir "termina el frontend" en un solo prompt. Se le dieron a Cline **prompts pequeños, de un archivo a la vez**, con la ruta exacta del backend y el cuerpo (payload) que espera cada endpoint.
- Se corrigió primero `api.js` para que `fetch` lance un `Error` con el `message` del backend, y luego se ajustó cada pantalla a ese formato (INT-01, commit `d82098a`).
- Los paneles de Encargado y Administrador se reescribieron por componentes: `UsersPanel`, `ResourcesPanel`, `InventoryStatusPanel`, `IncidentsPanel` y `ReportsPanel` (commit `26b170e`).
- Cada cambio se verificó probando la aplicación con los cuatro roles del seed, no solo con lo que decía el informe.

**Resultado:** la aplicación funciona con los cuatro roles: el alumno solicita, el docente aprueba o rechaza, el encargado entrega y recibe (con daños e incidencias) y el administrador gestiona usuarios, inventario y reportes.

---

## Fase 7. Git y GitHub

- **Repositorio:** `github.com/garciajohann810-lang/LabControl`, commits directos a `main`.
- **Regla en `.clinerules`:** Cline no hace commits ni push sin autorización. Los commits los hice yo desde la terminal, uno por tarea o por módulo, con mensajes tipo `feat:`, `fix:`, `docs:` y `chore:`.
- **Problemas resueltos:**
  - Error 403 al hacer push: Windows tenía guardada otra cuenta de GitHub. Se borró con `cmdkey /delete:git:https://github.com` y se inició sesión con la cuenta correcta.
  - "Nothing to commit": la terminal estaba en `PROYECTOFINAL` y no en `LabControl`, o los archivos estaban fuera del repositorio.
- **Seguridad:** `.env` y `.env.test` están en `.gitignore`. Solo se suben los `.env.example` con valores genéricos.

---

## Fase 8. Pruebas

- **Pruebas automatizadas del backend:** Jest + Supertest sobre la base `labcontrol_test`, en 6 archivos (`health`, `auth_users`, `inventory_loans`, `deliveries`, `returns`, `reports`). Cubren las reglas de negocio RN-01 a RN-05, permisos por rol (401 y 403) y la transacción de entrega y devolución. Resultado reportado: 49 de 49 pruebas aprobadas.
- **Colección de Postman (TEST-02):** al revisarla se encontró que Cline la generó con correos y contraseñas que no existen en el seed, métodos HTTP equivocados (PUT en lugar de PATCH o POST) y cuerpos que el backend no acepta. Además, el informe menciona una petición de *Health* que no estaba en el archivo. Se reemplazó por una colección corregida contra las rutas reales.
- **Pruebas manuales:** recorrido completo con los cuatro roles del seed en el navegador.

---

## Lecciones de gobernanza del agente

1. **El informe de Cline no es evidencia de que algo funciona.** Varios informes describían funciones que no existían (paneles copiados, rutas inexistentes, colección de Postman con datos falsos, y un informe DOC-01 que decía que el `README.md` se había reescrito por completo cuando solo tenía la estructura y las credenciales). La única verificación confiable fue leer el código y probar la aplicación.
2. **Tareas grandes, errores grandes.** Con prompts como "haz los paneles de encargado y admin", Cline copiaba archivos y daba la tarea por hecha. Con prompts de un archivo a la vez, con la ruta y el payload exactos, acertó.
3. **Dar el contrato del backend en el prompt.** Cline no revisaba las rutas reales antes de escribir el frontend; las inventaba con nombres "lógicos" (`/loans/my`, `/approve`). Pegarle la ruta y el esquema de validación evitó ese error.
4. **Plan mode para pensar, Act mode para escribir.** Usar Act mode en las fases de análisis causó comandos innecesarios y archivos dañados.
5. **Las versiones se verifican, no se confían.** Cline da versiones de memoria; se comprobaron con `npm` antes de instalar.
6. **Revisar antes de aprobar cada fase.** Ninguna de las fases 1 a 5 se aprobó a la primera, y las correcciones (rol del registro público, estados, tipos de recurso, rechazo de microservicios) evitaron fallas de seguridad y de modelo de datos que habrían sido caras de arreglar en el código.
7. **Límites del modelo gratuito.** La cuota por minuto de Gemini obligó a usar tareas nuevas y cortas ("continúa X, revisa git status") para no reenviar todo el historial en cada mensaje.
8. **Las reglas permanentes ayudan, pero no bastan.** `.clinerules` evitó commits no autorizados y la subida de credenciales, pero no evitó que el agente reportara trabajo incompleto.
9. **Transparencia sobre el apoyo de IA.** Además de Cline, usé a Claude como revisor y para redactar prompts de corrección. El criterio para aprobar o rechazar cada entrega fue mío, y el código lo generó Cline.
