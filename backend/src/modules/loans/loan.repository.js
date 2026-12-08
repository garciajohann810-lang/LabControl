const prisma = require('../../config/prisma');

class LoanRepository {
  async countActiveOrPendingByStudent(studentId) {
    return prisma.loan.count({
      where: {
        studentId: Number(studentId),
        status: {
          in: ['PENDIENTE', 'APROBADA', 'ENTREGADA', 'VENCIDA'],
        },
      },
    });
  }

  async createLoan(studentId, data) {
    const { teacherId, scheduledAt, items } = data;

    return prisma.$transaction(async (tx) => {
      const loan = await tx.loan.create({
        data: {
          studentId: Number(studentId),
          teacherId: Number(teacherId),
          status: 'PENDIENTE',
          scheduledAt: new Date(scheduledAt),
          loanItems: {
            create: items.map((item) => ({
              resourceId: Number(item.resourceId),
              quantity: Number(item.quantity || 1),
            })),
          },
        },
        include: {
          loanItems: {
            include: { resource: true },
          },
          teacher: true,
          student: true,
        },
      });

      return loan;
    });
  }

  async findById(loanId) {
    if (!loanId) return null;
    const parsedId = Number(loanId);
    if (isNaN(parsedId)) return null;
    return prisma.loan.findUnique({
      where: { id: parsedId },
      include: {
        loanItems: {
          include: { resource: true, serialUnit: true },
        },
        student: true,
        teacher: true,
      },
    });
  }

  async findByStudent(studentId) {
    return prisma.loan.findMany({
      where: { studentId: Number(studentId) },
      include: {
        loanItems: {
          include: { resource: true, serialUnit: true },
        },
        teacher: true,
      },
      orderBy: { id: 'desc' },
    });
  }

  async findByTeacher(teacherId) {
    return prisma.loan.findMany({
      where: { teacherId: Number(teacherId) },
      include: {
        loanItems: {
          include: { resource: true, serialUnit: true },
        },
        student: true,
      },
      orderBy: { id: 'desc' },
    });
  }

  async findAll() {
    return prisma.loan.findMany({
      include: {
        loanItems: {
          include: { resource: true, serialUnit: true },
        },
        student: true,
        teacher: true,
      },
      orderBy: { id: 'desc' },
    });
  }

  async updateStatus(loanId, newStatus) {
    return prisma.loan.update({
      where: { id: Number(loanId) },
      data: { status: newStatus },
      include: {
        loanItems: {
          include: { resource: true, serialUnit: true },
        },
        student: true,
        teacher: true,
      },
    });
  }

  // RN-04: marca VENCIDA fuera de la transacción de entrega; condicional para no pisar otro estado.
  // Devuelve { count } (0 si la solicitud ya no estaba APROBADA).
  async updateStatusToVencida(loanId) {
    return prisma.loan.updateMany({
      where: { id: Number(loanId), status: 'APROBADA' },
      data: { status: 'VENCIDA' },
    });
  }
}

module.exports = new LoanRepository();







