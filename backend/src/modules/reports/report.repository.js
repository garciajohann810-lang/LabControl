const prisma = require('../../config/prisma');

class ReportRepository {
  async getLoansByStudent(studentId) {
    return prisma.loan.findMany({
      where: { studentId: Number(studentId) },
      include: {
        loanItems: { include: { resource: true, serialUnit: true } },
        teacher: true,
      },
      orderBy: { id: 'desc' },
    });
  }

  async getAuditLogsByStudent(studentId) {
    // Alumno ve logs donde su userId sea el autor o el préstamo sea suyo
    return prisma.auditLog.findMany({
      where: {
        OR: [
          { userId: Number(studentId) },
          { loan: { studentId: Number(studentId) } },
        ],
      },
      orderBy: { id: 'desc' },
      take: 100,
    });
  }

  async getLoansByTeacher(teacherId) {
    return prisma.loan.findMany({
      where: { teacherId: Number(teacherId) },
      include: {
        loanItems: { include: { resource: true, serialUnit: true } },
        student: true,
      },
      orderBy: { id: 'desc' },
    });
  }

  async getAuditLogsByTeacher(teacherId) {
    return prisma.auditLog.findMany({
      where: {
        OR: [
          { userId: Number(teacherId) },
          { loan: { teacherId: Number(teacherId) } },
        ],
      },
      orderBy: { id: 'desc' },
      take: 100,
    });
  }

  async getAllLoans() {
    return prisma.loan.findMany({
      include: {
        loanItems: { include: { resource: true, serialUnit: true } },
        student: true,
        teacher: true,
      },
      orderBy: { id: 'desc' },
    });
  }

  async getActiveLoans() {
    return prisma.loan.findMany({
      where: {
        status: { in: ['APROBADA', 'ENTREGADA', 'VENCIDA'] },
      },
      include: {
        loanItems: { include: { resource: true, serialUnit: true } },
        student: true,
        teacher: true,
      },
      orderBy: { id: 'desc' },
    });
  }

  async getAllAuditLogs() {
    return prisma.auditLog.findMany({
      include: {
        user: { select: { id: true, name: true, email: true, role: true } },
      },
      orderBy: { id: 'desc' },
      take: 200,
    });
  }

  async getAllIncidents() {
    return prisma.incident.findMany({
      include: {
        resource: true,
        serialUnit: true,
        loan: { include: { student: true, teacher: true } },
      },
      orderBy: { id: 'desc' },
    });
  }

  async getUsageStats() {
    // Estadísticas de uso por recurso (número de veces solicitado/prestado)
    const resourceUsage = await prisma.loanItem.groupBy({
      by: ['resourceId'],
      _count: {
        id: true,
      },
      _sum: {
        quantity: true,
      },
      orderBy: {
        _count: {
          id: 'desc',
        },
      },
    });

    const resources = await prisma.resource.findMany();
    return resourceUsage.map((item) => {
      const res = resources.find((r) => r.id === item.resourceId);
      return {
        resourceId: item.resourceId,
        resourceName: res ? res.name : 'Desconocido',
        resourceType: res ? res.type : 'DESCONOCIDO',
        totalTimesLoaned: item._count.id,
        totalQuantityLoaned: item._sum.quantity || 0,
      };
    });
  }
}

module.exports = new ReportRepository();
