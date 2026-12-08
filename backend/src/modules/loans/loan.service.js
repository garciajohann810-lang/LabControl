const loanRepository = require('./loan.repository');
const prisma = require('../../config/prisma');
const { logAudit } = require('../../shared/audit.service');
const incidentService = require('../incidents/incident.service');

class LoanService {
  async createLoan(studentId, payload) {
    const { teacherId, scheduledAt, items } = payload;

    const teacher = await prisma.user.findUnique({
      where: { id: Number(teacherId) },
    });
    if (!teacher || teacher.role !== 'ROLE_DOCENTE' || !teacher.active) {
      throw new Error('El docente seleccionado no es válido o está inactivo (RN-01)');
    }

    const activeCount = await loanRepository.countActiveOrPendingByStudent(studentId);
    if (activeCount >= 2) {
      throw new Error('El alumno ya cuenta con el límite máximo de 2 préstamos activos o pendientes (RN-03)');
    }

    for (const item of items) {
      const resource = await prisma.resource.findUnique({
        where: { id: Number(item.resourceId) },
        include: { serialUnits: true },
      });

      if (!resource || !resource.active) {
        throw new Error(`El recurso con ID ${item.resourceId} no existe o está inactivo (RN-05)`);
      }

      const qty = Number(item.quantity || 1);

      if (resource.type === 'CANTIDAD') {
        if (resource.stockAvailable < qty) {
          throw new Error(`Stock disponible insuficiente para "${resource.name}". Disponible: ${resource.stockAvailable} (RN-05)`);
        }
      } else if (resource.type === 'SERIE') {
        const availableUnitsCount = resource.serialUnits.filter(u => u.status === 'DISPONIBLE').length;
        if (availableUnitsCount < qty) {
          throw new Error(`No hay suficientes unidades disponibles con serie para "${resource.name}" (RN-05)`);
        }
      }
    }

    const loan = await loanRepository.createLoan(studentId, payload);

    await logAudit({
      userId: studentId,
      loanId: loan.id,
      action: 'CREATE_LOAN_REQUEST',
      targetTable: 'loans',
      targetId: loan.id,
      previousState: null,
      newState: 'PENDIENTE',
      details: JSON.stringify({ teacherId, items }),
    });

    return loan;
  }

  async cancelLoan(loanId, user) {
    const loan = await loanRepository.findById(loanId);
    if (!loan) throw new Error('Solicitud de préstamo no encontrada');

    if (user.role === 'ROLE_ALUMNO') {
      if (loan.studentId !== user.userId) {
        const error = new Error('Acceso denegado: no puedes cancelar solicitudes ajenas');
        error.statusCode = 403;
        throw error;
      }
      if (loan.status !== 'PENDIENTE') {
        throw new Error('Solo se pueden cancelar solicitudes en estado PENDIENTE');
      }
    } else if (user.role !== 'ROLE_ADMIN') {
      const error = new Error('No autorizado');
      error.statusCode = 403;
      throw error;
    }

    const previousStatus = loan.status;
    const updatedLoan = await loanRepository.updateStatus(loanId, 'CANCELADA');

    await logAudit({
      userId: user.userId,
      loanId: loan.id,
      action: 'CANCEL_LOAN',
      targetTable: 'loans',
      targetId: loan.id,
      previousState: previousStatus,
      newState: 'CANCELADA',
    });

    return updatedLoan;
  }

  async resolveLoan(loanId, action, user) {
    const loan = await loanRepository.findById(loanId);
    if (!loan) throw new Error('Solicitud de préstamo no encontrada');

    if (user.role === 'ROLE_DOCENTE') {
      if (loan.teacherId !== user.userId) {
        const error = new Error('Acceso denegado: el docente B no puede resolver solicitudes dirigidas al docente A');
        error.statusCode = 403;
        throw error;
      }
    } else if (user.role !== 'ROLE_ADMIN' && user.role !== 'ROLE_ENCARGADO') {
      const error = new Error('No autorizado para resolver solicitudes');
      error.statusCode = 403;
      throw error;
    }

    if (loan.status !== 'PENDIENTE') {
      throw new Error(`La solicitud ya se encuentra en estado ${loan.status} y no puede ser modificada`);
    }

    const newStatus = action === 'APROBAR' ? 'APROBADA' : 'RECHAZADA';
    const previousStatus = loan.status;

    const updatedLoan = await loanRepository.updateStatus(loanId, newStatus);

    await logAudit({
      userId: user.userId,
      loanId: loan.id,
      action: `RESOLVE_LOAN_${action}`,
      targetTable: 'loans',
      targetId: loan.id,
      previousState: previousStatus,
      newState: newStatus,
    });

    return updatedLoan;
  }

  // DELIV-01: Entrega atómica con validación de vigencia RN-04
  async deliverLoan(loanId, payload, user) {
    if (user.role !== 'ROLE_ENCARGADO' && user.role !== 'ROLE_ADMIN') {
      const error = new Error('No autorizado para registrar entregas (requiere ROLE_ENCARGADO o ROLE_ADMIN)');
      error.statusCode = 403;
      throw error;
    }

    const loan = await loanRepository.findById(loanId);
    if (!loan) throw new Error('Solicitud de préstamo no encontrada');

    if (loan.status !== 'APROBADA') {
      throw new Error(`La solicitud debe estar APROBADA para ser entregada. Estado actual: ${loan.status} (RN-02)`);
    }

    const now = new Date();
    const scheduledAt = new Date(loan.scheduledAt);
    const diffMinutes = (now - scheduledAt) / (1000 * 60);

    if (diffMinutes > 60) {
      // VENCIDA se persiste fuera de la transacción de entrega (si no, el rollback la revertiría).
      const vencidaResult = await loanRepository.updateStatusToVencida(loanId);
      if (vencidaResult.count > 0) {
        await logAudit({
          userId: user.userId,
          loanId: loan.id,
          action: 'MARK_LOAN_VENCIDA',
          targetTable: 'loans',
          targetId: loan.id,
          previousState: 'APROBADA',
          newState: 'VENCIDA',
          details: JSON.stringify({ diffMinutes, scheduledAt }),
        });
      }
      throw new Error(`La solicitud ha vencido (han pasado más de 60 minutos desde la hora acordada). Estado actualizado a VENCIDA (RN-04)`);
    }

    this._assertAllItemsCovered(loan, payload.items, 'entregar');

    return prisma.$transaction(async (tx) => {
      const updateResult = await tx.loan.updateMany({
        where: { id: Number(loanId), status: 'APROBADA' },
        data: {
          status: 'ENTREGADA',
          deliveredAt: new Date(),
        },
      });

      if (updateResult.count === 0) {
        throw new Error('La solicitud ya fue procesada o entregada simultáneamente por otro proceso');
      }

      for (const itemPayload of payload.items) {
        const loanItem = loan.loanItems.find((li) => li.id === Number(itemPayload.loanItemId));
        if (!loanItem) {
          throw new Error(`Ítem del préstamo no corresponde con el ID ${itemPayload.loanItemId}`);
        }

        const resource = loanItem.resource;
        const requestedQty = loanItem.quantity;

        if (resource.type === 'SERIE') {
          const serialUnitId = itemPayload.serialUnitId;
          if (!serialUnitId) {
            throw new Error(`Se requiere serialUnitId para el recurso con serie "${resource.name}"`);
          }

          const serialUnit = await tx.serialUnit.findUnique({
            where: { id: Number(serialUnitId) },
          });

          if (!serialUnit || serialUnit.resourceId !== resource.id) {
            throw new Error(`La unidad con serie ID ${serialUnitId} no pertenece al recurso ${resource.name}`);
          }

          if (serialUnit.status !== 'DISPONIBLE') {
            throw new Error(`La unidad con serie ${serialUnit.serialNumber} no se encuentra DISPONIBLE (estado actual: ${serialUnit.status})`);
          }

          // Actualización condicional: solo pasa a PRESTADO si sigue DISPONIBLE
          const unitUpdate = await tx.serialUnit.updateMany({
            where: { id: Number(serialUnitId), status: 'DISPONIBLE' },
            data: { status: 'PRESTADO' },
          });
          if (unitUpdate.count === 0) {
            throw new Error(`La unidad con serie ${serialUnit.serialNumber} ya no está DISPONIBLE`);
          }

          await tx.loanItem.update({
            where: { id: loanItem.id },
            data: { serialUnitId: Number(serialUnitId) },
          });
        } else if (resource.type === 'CANTIDAD') {
          const stockUpdate = await tx.resource.updateMany({
            where: {
              id: resource.id,
              stockAvailable: { gte: requestedQty },
            },
            data: {
              stockAvailable: { decrement: requestedQty },
            },
          });

          if (stockUpdate.count === 0) {
            throw new Error(`Stock disponible insuficiente para "${resource.name}" al momento de la entrega`);
          }
        }
      }

      await logAudit({
        userId: user.userId,
        loanId: loan.id,
        action: 'DELIVER_LOAN',
        targetTable: 'loans',
        targetId: loan.id,
        previousState: 'APROBADA',
        newState: 'ENTREGADA',
        details: JSON.stringify(payload.items),
      }, tx);

      return tx.loan.findUnique({
        where: { id: Number(loanId) },
        include: {
          loanItems: { include: { resource: true, serialUnit: true } },
          student: true,
          teacher: true,
        },
      });
    });
  }
  // DELIV-02: Devoluciones e incidencias
  async returnLoan(loanId, payload, user) {
    if (user.role !== 'ROLE_ENCARGADO' && user.role !== 'ROLE_ADMIN') {
      const error = new Error('No autorizado para registrar devoluciones (requiere ROLE_ENCARGADO o ROLE_ADMIN)');
      error.statusCode = 403;
      throw error;
    }

    const loan = await loanRepository.findById(loanId);
    if (!loan) throw new Error('Préstamo no encontrado');

    if (loan.status !== 'ENTREGADA') {
      throw new Error(`Solo se pueden devolver préstamos en estado ENTREGADA (una solicitud VENCIDA nunca se entregó). Estado actual: ${loan.status}`);
    }

    this._assertAllItemsCovered(loan, payload.items, 'devolver');

    return prisma.$transaction(async (tx) => {
      const updateResult = await tx.loan.updateMany({
        where: { id: Number(loanId), status: 'ENTREGADA' },
        data: {
          status: 'DEVUELTA',
          returnedAt: new Date(),
        },
      });

      if (updateResult.count === 0) {
        throw new Error('El préstamo ya fue devuelto o procesado simultáneamente');
      }

      for (const itemPayload of payload.items) {
        const loanItem = loan.loanItems.find((li) => li.id === Number(itemPayload.loanItemId));
        if (!loanItem) {
          throw new Error(`Ítem de préstamo ID ${itemPayload.loanItemId} no encontrado en este préstamo`);
        }

        const resource = loanItem.resource;

        if (resource.type === 'SERIE') {
          const serialUnit = loanItem.serialUnit;
          if (!serialUnit) {
            throw new Error(`El ítem con serie no tiene unidad asignada`);
          }

          if (itemPayload.damaged) {
            await tx.serialUnit.update({
              where: { id: serialUnit.id },
              data: { status: 'DANADO' },
            });

            await incidentService.registerIncident({
              loanId: loan.id,
              resourceId: resource.id,
              serialUnitId: serialUnit.id,
              quantity: 1,
              description: itemPayload.incidentDescription || 'Unidad devuelta con daños',
            }, user, tx);
          } else {
            await tx.serialUnit.update({
              where: { id: serialUnit.id },
              data: { status: 'DISPONIBLE' },
            });
          }
        } else if (resource.type === 'CANTIDAD') {
          const totalLoaned = loanItem.quantity;
          // damagedQuantity por ítem; si solo se envía damaged=true se asume todo el ítem dañado
          const damagedQty = itemPayload.damagedQuantity > 0
            ? Number(itemPayload.damagedQuantity)
            : (itemPayload.damaged ? totalLoaned : 0);

          if (damagedQty < 0 || damagedQty > totalLoaned) {
            throw new Error(`Cantidad dañada inválida (${damagedQty}) para el préstamo de ${totalLoaned} unidades`);
          }
          const goodQty = totalLoaned - damagedQty;

          if (goodQty > 0) {
            await tx.resource.update({
              where: { id: resource.id },
              data: {
                stockAvailable: { increment: goodQty },
              },
            });
          }

          if (damagedQty > 0) {
            await tx.resource.update({
              where: { id: resource.id },
              data: {
                stockDamaged: { increment: damagedQty },
              },
            });

            await incidentService.registerIncident({
              loanId: loan.id,
              resourceId: resource.id,
              quantity: damagedQty,
              description: itemPayload.incidentDescription || `Devolución con ${damagedQty} unidades dañadas`,
            }, user, tx);
          }
        }
      }

      await logAudit({
        userId: user.userId,
        loanId: loan.id,
        action: 'RETURN_LOAN',
        targetTable: 'loans',
        targetId: loan.id,
        previousState: 'ENTREGADA',
        newState: 'DEVUELTA',
        details: JSON.stringify(payload.items),
      }, tx);

      return tx.loan.findUnique({
        where: { id: Number(loanId) },
        include: {
          loanItems: { include: { resource: true, serialUnit: true } },
          incidents: true,
          student: true,
          teacher: true,
        },
      });
    });
  }



  // Exige que el payload cubra todos los ítems del préstamo, sin repetidos ni ajenos.
  _assertAllItemsCovered(loan, payloadItems, verb) {
    const loanItemIds = loan.loanItems.map((li) => li.id);
    const payloadIds = payloadItems.map((i) => Number(i.loanItemId));

    if (new Set(payloadIds).size !== payloadIds.length) {
      throw new Error('El detalle contiene ítems duplicados');
    }
    const unknown = payloadIds.find((id) => !loanItemIds.includes(id));
    if (unknown !== undefined) {
      throw new Error(`Ítem de préstamo ID ${unknown} no encontrado en este préstamo`);
    }
    if (payloadIds.length !== loanItemIds.length) {
      throw new Error(`Debe indicar todos los ítems del préstamo a ${verb}`);
    }
  }

  async getLoansByUser(user) {
    if (user.role === 'ROLE_ALUMNO') {
      return loanRepository.findByStudent(user.userId);
    } else if (user.role === 'ROLE_DOCENTE') {
      return loanRepository.findByTeacher(user.userId);
    } else if (user.role === 'ROLE_ENCARGADO' || user.role === 'ROLE_ADMIN') {
      return loanRepository.findAll();
    }
    return [];
  }

  async getLoanById(loanId, user) {
    const loan = await loanRepository.findById(loanId);
    if (!loan) throw new Error('Préstamo no encontrado');

    if (user.role === 'ROLE_ALUMNO' && loan.studentId !== user.userId) {
      const error = new Error('Acceso denegado: solo puedes ver tus propias solicitudes');
      error.statusCode = 403;
      throw error;
    }
    if (user.role === 'ROLE_DOCENTE' && loan.teacherId !== user.userId) {
      const error = new Error('Acceso denegado: solo puedes ver solicitudes dirigidas a ti');
      error.statusCode = 403;
      throw error;
    }

    return loan;
  }
}

module.exports = new LoanService();
