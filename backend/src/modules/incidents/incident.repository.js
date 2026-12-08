const prisma = require('../../config/prisma');

const incidentInclude = {
  resource: { select: { id: true, name: true, type: true } },
  serialUnit: { select: { id: true, serialNumber: true, status: true } },
  reportedBy: { select: { id: true, name: true, role: true } },
  loan: { select: { id: true, status: true, studentId: true, teacherId: true } },
};

class IncidentRepository {
  // `client` permite ejecutar la creación dentro de una transacción (tx) de Prisma
  async create(data, client = prisma) {
    return client.incident.create({ data });
  }

  async findAll() {
    return prisma.incident.findMany({
      include: incidentInclude,
      orderBy: { id: 'desc' },
    });
  }

  async findByLoan(loanId) {
    return prisma.incident.findMany({
      where: { loanId: Number(loanId) },
      include: incidentInclude,
      orderBy: { id: 'desc' },
    });
  }

  async findById(incidentId) {
    const parsedId = Number(incidentId);
    if (!incidentId || isNaN(parsedId)) return null;
    return prisma.incident.findUnique({
      where: { id: parsedId },
      include: incidentInclude,
    });
  }
}

module.exports = new IncidentRepository();
