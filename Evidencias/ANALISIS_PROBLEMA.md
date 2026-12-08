# Documento de Análisis de Sistemas — LabControl

## 1. Descripción formal del problema
En la institución educativa actual, la administración y control de los recursos tecnológicos y de laboratorio (laptops, proyectores, cables, herramientas, etc.) se realiza mediante procesos manuales e informales (registros en papel, hojas de cálculo dispersas o solicitudes verbales). Esta falta de un mecanismo centralizado y automatizado genera las siguientes problemáticas críticas:

- **Falta de visibilidad en tiempo real:** imposibilidad de conocer con certeza la disponibilidad exacta de los equipos, provocando cuellos de botella o negación de recursos a estudiantes y docentes.
- **Incertidumbre en la asignación de responsabilidades:** no existe un seguimiento riguroso de qué usuario (alumno o docente) tiene en su poder un equipo específico, ni un control estricto de las fechas y horas límite de devolución.
- **Deficiente trazabilidad del estado físico:** ausencia de un registro histórico sobre las condiciones en las que se entregan y regresan los equipos, lo que dificulta detectar a tiempo daños, mal uso o pérdida de material, así como asignar responsabilidades.
- **Informes y auditorías ineficaces:** dificultad para generar reportes históricos de movimientos, estadísticas de uso y control de inventario para la toma de decisiones.

---

## 2. Objetivo general del sistema
Desarrollar e implementar una aplicación web centralizada denominada **LabControl** para optimizar la gestión del inventario y automatizar el ciclo de vida completo de los préstamos de recursos en los laboratorios universitarios, garantizando trazabilidad, disponibilidad en tiempo real y seguridad en el control de devoluciones y estados de los equipos.

---

## 3. Objetivos específicos
1. **Centralizar el catálogo de inventario:** mantener un registro digital actualizado, categorizado y detallado de todos los recursos disponibles, distinguiendo entre equipos con número de serie y recursos por cantidad.
2. **Gestionar flujos de solicitud y autorización:** proveer un flujo de trabajo digital donde los alumnos puedan solicitar préstamos seleccionando al docente correspondiente y los docentes puedan autorizarlos.
3. **Controlar entregas y devoluciones:** agilizar el proceso en ventanilla a cargo del encargado de laboratorio mediante el registro preciso de entregas y recepciones, validando plazos y estados.
4. **Monitorear condiciones y daños:** registrar el estado físico del equipo tanto a la salida como a la entrada, permitiendo reportar y dar seguimiento a incidencias o daños.
5. **Asegurar la trazabilidad histórica:** generar un historial completo de movimientos por usuario, recurso y laboratorio, accesible mediante reportes y consultas para administradores y encargados.

---

## 4. Alcance inicial del proyecto
El proyecto **LabControl** incluirá en su primera versión (MVP):

- **Módulo de autenticación y control de accesos:** registro de usuarios, inicio de sesión con credenciales propias y JWT, y gestión de roles por el Administrador.
- **Módulo de inventario:** altas, bajas, ediciones y consulta del catálogo de recursos (equipos con número de serie y recursos por cantidad).
- **Módulo de préstamos y solicitudes:** solicitud por parte de alumnos (eligiendo docente), cancelación por el alumno, autorización por el docente seleccionado, y entrega y recepción por parte del encargado de laboratorio.
- **Módulo de gestión de incidencias:** registro de recursos devueltos con daños o faltantes.
- **Módulo de historial y reportes:** consulta de movimientos históricos y estado actual de los préstamos.

*Fuera del alcance inicial:* pasarelas de pago, multas económicas, biometría e integraciones con sistemas institucionales externos.

---

## 5. Requerimientos funcionales

| ID | Módulo | Descripción | Actor principal |
|:---|:---|:---|:---|
| **RF-01** | Autenticación | El sistema debe permitir el registro de usuarios, el inicio de sesión con credenciales propias y la autenticación basada en tokens JWT. | Todos |
| **RF-02** | Gestión de usuarios | El Administrador debe poder dar de alta, editar, dar de baja y asignar roles (Alumno, Docente, Encargado, Administrador) a los usuarios. | Administrador |
| **RF-03** | Inventario | El Administrador debe poder registrar, actualizar, dar de baja y clasificar recursos (equipos con número de serie y recursos por cantidad). | Administrador |
| **RF-04** | Catálogo y disponibilidad | Los usuarios deben poder consultar el catálogo de recursos y verificar su disponibilidad en tiempo real según el tipo de recurso. | Alumno, Docente, Encargado |
| **RF-05** | Solicitud de préstamo | El Alumno debe poder crear una solicitud indicando fecha, hora estimada y recursos requeridos, seleccionando al docente que debe autorizarla. | Alumno |
| **RF-06** | Cancelación de solicitud | El Alumno debe poder cancelar sus solicitudes mientras estén en estado pendiente. | Alumno |
| **RF-07** | Autorización | El Docente debe poder revisar, aprobar o rechazar únicamente las solicitudes que le hayan sido dirigidas. | Docente |
| **RF-08** | Entrega de equipos | El Encargado de laboratorio debe validar la solicitud aprobada (si pasó más de 1 hora de la hora acordada, se marca como vencida) y registrar la entrega física. | Encargado |
| **RF-09** | Devolución de equipos | El Encargado de laboratorio debe registrar la recepción de los recursos y verificar el estado físico en el que se devuelven. | Encargado |
| **RF-10** | Control de daños | El Encargado de laboratorio debe poder reportar anomalías o daños en los recursos devueltos, asociándolos al responsable. | Encargado |
| **RF-11** | Historial y reportes | El Administrador y el Encargado deben poder consultar el historial de movimientos, los préstamos activos y reportes de uso. | Administrador, Encargado |
| **RF-12** | Consulta de préstamos | El Alumno y el Docente deben poder consultar el historial y estado de sus propios préstamos. | Alumno, Docente |

---

## 6. Requerimientos no funcionales

- **RNF-01 (Rendimiento):** las consultas de disponibilidad y la navegación general deben responder de manera ágil en el entorno local de desarrollo.
- **RNF-02 (Seguridad):** las contraseñas se almacenan con hash seguro (bcrypt). El control de acceso se valida por rol en cada ruta y endpoint mediante JWT.
- **RNF-03 (Usabilidad):** la interfaz web debe ser responsiva y adaptarse a diferentes tamaños de pantalla (computadoras y dispositivos móviles).
- **RNF-04 (Mantenibilidad):** el código debe estructurarse de forma modular y limpia, para facilitar su comprensión, pruebas y despliegue local.

---

## 7. Reglas de negocio

- **RN-01 (Relación solicitud-docente):** al crear una solicitud, el alumno debe seleccionar obligatoriamente al docente que la autorizará. Ningún docente puede autorizar solicitudes que no estén dirigidas a él.
- **RN-02 (Requisito de autorización):** ningún préstamo solicitado por un alumno puede ser entregado si no cuenta antes con la autorización del docente seleccionado.
- **RN-03 (Límite de préstamos activos):** un alumno puede tener como máximo 2 préstamos activos al mismo tiempo. No podrá crear una nueva solicitud si ya tiene 2 activos o pendientes de devolución.
- **RN-04 (Validación de vigencia en la entrega):** al momento de la entrega, si pasó más de 1 hora de la hora acordada, la solicitud se marca como vencida y no se puede entregar.
- **RN-05 (Integridad del inventario):** un recurso en estado "Dañado", "En mantenimiento" o "De baja" no puede incluirse en nuevas solicitudes.

---

## 8. Gestión de recursos y disponibilidad
El sistema distingue dos tipos de recursos:

1. **Equipos con número de serie (ej. laptops, proyectores):**
   - Cada unidad es única y se identifica por su número de serie o código patrimonial.
   - *Disponibilidad:* al ser prestada, esa unidad exacta queda no disponible hasta que se registre su devolución.
2. **Recursos por cantidad (ej. cables, herramientas, componentes):**
   - Se gestionan por cantidad total en stock (ej. 20 cables HDMI, 5 multímetros).
   - *Disponibilidad:* el sistema controla la cantidad total y la disponible. Al entregar un préstamo se descuentan unidades del stock y al devolverlas se reintegran.

---

## 9. Estados y transiciones

### Estados de la solicitud / préstamo
1. **Pendiente:** creada por el alumno, esperando la autorización del docente.
2. **Aprobada:** autorizada por el docente, lista para retirarse en el laboratorio.
3. **Rechazada:** denegada por el docente.
4. **Entregada:** el recurso fue entregado físicamente al alumno.
5. **Devuelta:** el recurso fue devuelto al laboratorio.
6. **Vencida:** la solicitud aprobada superó la hora de tolerancia sin ser retirada.
7. **Cancelada:** anulada por el alumno mientras estaba pendiente.

*Transiciones permitidas:*
- Pendiente → Aprobada (Docente)
- Pendiente → Rechazada (Docente)
- Pendiente → Cancelada (Alumno)
- Aprobada → Entregada (Encargado, si transcurrió 1 hora o menos)
- Aprobada → Vencida (al intentar la entrega, si transcurrió más de 1 hora)
- Entregada → Devuelta (Encargado, al recibir el recurso)

### Estados del recurso
1. **Disponible:** listo para ser solicitado.
2. **Prestado:** entregado actualmente a un usuario.
3. **Dañado:** reportado con desperfectos tras una devolución.
4. **En mantenimiento:** en reparación o revisión.
5. **De baja:** obsoleto o inservible, retirado definitivamente del inventario.

*Transiciones permitidas:*
- Disponible → Prestado (al entregar el préstamo)
- Prestado → Disponible (al devolver sin daños)
- Prestado → Dañado (al devolver con daños reportados)
- Dañado → En mantenimiento (Administrador o Encargado)
- En mantenimiento → Disponible (reparado)
- Cualquier estado excepto Prestado → De baja (Administrador)

---

## 10. Riesgos del proyecto (técnicos y de proyecto)

1. **Tiempo limitado**
   - *Riesgo:* cronograma ajustado para completar el MVP.
   - *Mitigación:* priorizar las funcionalidades esenciales y avanzar por módulos pequeños.
2. **Errores en código generado por IA**
   - *Riesgo:* inconsistencias o bugs en el código generado por el agente.
   - *Mitigación:* revisar el código y probar cada módulo antes de pasar al siguiente.
3. **Límites de la API gratuita del agente**
   - *Riesgo:* la cuota gratuita de la API de IA (Gemini) puede agotarse y detener el desarrollo.
   - *Mitigación:* trabajar con tareas pequeñas y conversaciones cortas, esperar al reinicio de la cuota y guardar avances con frecuencia.
4. **Configuración de MySQL local**
   - *Riesgo:* problemas de conexión o diferencias de entorno (puerto 3307 en XAMPP).
   - *Mitigación:* documentar la versión, el puerto y las variables de entorno (.env.example) y dejar scripts de inicialización de la base de datos.
5. **Resistencia al cambio**
   - *Riesgo:* usuarios acostumbrados a procesos informales.
   - *Mitigación:* interfaces intuitivas y flujos simples.