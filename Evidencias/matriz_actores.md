# Matriz de Actores y Responsabilidades — LabControl

Basada en `Evidencias/ANALISIS_PROBLEMA.md` (Fase 1, aprobada).

## 1. Actores y responsabilidades

| Actor | Tipo | Responsabilidades principales | Operaciones permitidas | Rol (JWT) |
| :--- | :--- | :--- | :--- | :--- |
| **Administrador** | Principal | Gestión del sistema, del inventario y de los usuarios. | • CRUD de usuarios y asignación de roles<br>• CRUD de recursos de inventario<br>• Cambiar estado de recursos (Baja, En mantenimiento, Disponible)<br>• Consultar historial completo y reportes | `ROLE_ADMIN` |
| **Encargado de laboratorio** | Principal | Control operativo en ventanilla: entregas, devoluciones, incidencias y mantenimiento. | • Consultar catálogo y disponibilidad<br>• Validar solicitudes aprobadas y registrar entrega<br>• Registrar devolución (Disponible o Dañado)<br>• Pasar recursos dañados a mantenimiento y regresarlos a Disponible<br>• Consultar historial y préstamos activos | `ROLE_ENCARGADO` |
| **Docente** | Principal | Autorizar o rechazar las solicitudes dirigidas a él. | • Consultar catálogo y disponibilidad<br>• Aprobar o rechazar solicitudes dirigidas a él<br>• Consultar las solicitudes que le dirigieron y su resolución | `ROLE_DOCENTE` |
| **Alumno** | Principal | Solicitar préstamos y dar seguimiento a sus solicitudes. | • Consultar catálogo y disponibilidad<br>• Crear solicitud eligiendo docente (máx. 2 activos o pendientes)<br>• Cancelar solicitud pendiente<br>• Consultar estado e historial de sus propios préstamos | `ROLE_ALUMNO` |
| **Sistema** | Secundario | Tareas automáticas y transversales. | • Validar JWT y rol en cada petición<br>• Marcar solicitudes como vencidas al intentar la entrega (RN-04)<br>• Validar el límite de 2 préstamos (RN-03)<br>• Actualizar stock y estados | — |

## 2. Matriz actores-módulos

| Módulo | Alumno | Docente | Encargado | Administrador |
| :--- | :---: | :---: | :---: | :---: |
| **1. Autenticación** | Login y registro | Login | Login | Login |
| **2. Gestión de usuarios** | ❌ | ❌ | ❌ | **CRUD completo y roles** |
| **3. Inventario** | ❌ | 👁️ Catálogo y disponibilidad | 👁️ Catálogo y disponibilidad | **CRUD completo** |
| **4. Solicitudes y préstamos** | **Crear**, **cancelar** (propias), consultar | **Aprobar / rechazar** (dirigidas a él), consultar | 👁️ Consultar aprobadas y vencidas | 👁️ Consultar todos |
| **5. Entregas y devoluciones** | 👁️ Estado propio | ❌ | **Registrar entrega y devolución** | 👁️ Consultar |
| **6. Incidencias y mantenimiento** | ❌ | ❌ | **Registrar daños y gestionar mantenimiento** | 👁️ Consultar y gestionar estados |
| **7. Historial y reportes** | 👁️ Propio | 👁️ Solicitudes dirigidas a él | 👁️ General | **Completo y reportes** |

Leyenda: **negrita** = operación completa, 👁️ = solo consulta, ❌ = sin acceso.

## 3. Registro público y asignación de roles
- El registro público crea siempre un usuario con rol **Alumno** (`ROLE_ALUMNO`).
- Nadie puede autoasignarse Docente, Encargado o Administrador.
- Solo el **Administrador** puede asignar o cambiar roles desde Gestión de usuarios.

## 4. Responsables del ciclo de estados del recurso
1. **Prestado → Dañado:** el Encargado, al procesar la devolución y detectar daños.
2. **Dañado → En mantenimiento:** el Encargado o el Administrador.
3. **En mantenimiento → Disponible:** el Encargado o el Administrador, una vez reparado.
4. **Cualquier estado (excepto Prestado) → De baja:** solo el Administrador.

## 5. Resolución de conflictos de permisos

**A. ¿Un docente puede solicitar préstamos?** No en el MVP. El Docente solo autoriza, y en el MVP solo el Alumno crea solicitudes. Un docente que necesite equipo lo resuelve directamente con el Encargado, fuera del sistema.

**B. ¿Quién cancela o cierra un préstamo?**
- Cancelar: solo el Alumno que creó la solicitud, y solo en estado *Pendiente*.
- Cerrar (devolución): solo el Encargado, al registrar la recepción física (*Entregada → Devuelta*).

**C. ¿Un alumno puede ver o modificar solicitudes de otro?** No. Las consultas filtran por el ID del usuario del token JWT y cualquier acceso ajeno responde 403 Forbidden.

**D. Operaciones que requieren autorización explícita**
- Crear solicitud: `ROLE_ALUMNO`.
- Aprobar o rechazar: `ROLE_DOCENTE` y la solicitud debe estar dirigida a ese docente.
- Registrar entrega, devolución, daños y mantenimiento: `ROLE_ENCARGADO` (el mantenimiento también `ROLE_ADMIN`).
- Gestionar usuarios e inventario: `ROLE_ADMIN`.

## 6. Caso: el alumno no devuelve el equipo
- El préstamo permanece en *Entregada* y el recurso en *Prestado*, por lo que no aparece como disponible.
- El préstamo cuenta como activo (RN-03). Con 2 activos el alumno no puede crear nuevas solicitudes.
- Cuando el alumno regresa el equipo, el Encargado registra la devolución (RF-09): si está bien pasa a *Devuelta* y el recurso a *Disponible*; si tiene daños, el Encargado registra la incidencia (RF-10) y el recurso pasa a *Dañado*.

**Limitación conocida del MVP:** si el equipo nunca se recupera, el préstamo queda en *Entregada* y el alumno bloqueado hasta que el Administrador resuelva el caso fuera del sistema (por ejemplo, dando de baja el recurso). Un estado "Extraviado" o "Atrasado" puede agregarse en una versión futura.

## Historial de correcciones
- Se aclaró que el Docente solo autoriza y no solicita préstamos, y se limitó su vista a las solicitudes que le dirigieron.
- Se definió que el registro público crea siempre un Alumno y solo el Administrador asigna roles.
- Se definió quién marca Dañado, quién pasa a mantenimiento y quién regresa a Disponible.
- Se agregó el actor secundario Sistema.
- Se documentó el caso de no devolución y su limitación en el MVP.