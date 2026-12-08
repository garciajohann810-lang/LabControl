const loanRepository = require('./loan.repository');
const prisma = require('../../config/prisma');
const { logAudit } = require('../../shared/audit.service');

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
