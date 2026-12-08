const prisma = require('../../config/prisma');

class InventoryRepository {
  async findAll(includeInactive = false) {
    const where = includeInactive ? {} : { active: true };
    return prisma.resource.findMany({
      where,
      include: {
        serialUnits: true,
      },
      orderBy: { id: 'asc' },
    });
  }

  async findById(id) {
    return prisma.resource.findUnique({
      where: { id: Number(id) },
      include: {
        serialUnits: true,
      },
    });
  }

  async findSerialUnitById(id) {
    return prisma.serialUnit.findUnique({
      where: { id: Number(id) },
      include: { resource: true },
    });
  }

  async findSerialUnitByNumber(serialNumber) {
    return prisma.serialUnit.findUnique({
      where: { serialNumber },
      include: { resource: true },
    });
  }

  async createResource(data) {
    const { serialNumbers, ...resourceData } = data;
    
    return prisma.$transaction(async (tx) => {
      const resource = await tx.resource.create({
        data: {
          ...resourceData,
          stockTotal: resourceData.type === 'SERIE' && serialNumbers ? serialNumbers.length : (resourceData.stockTotal || 0),
          stockAvailable: resourceData.type === 'SERIE' && serialNumbers ? serialNumbers.length : (resourceData.stockTotal || 0),
          stockDamaged: 0,
          stockMaintenance: 0,
        },
      });

      if (resourceData.type === 'SERIE' && serialNumbers && serialNumbers.length > 0) {
        for (const sn of serialNumbers) {
          await tx.serialUnit.create({
            data: {
              resourceId: resource.id,
              serialNumber: sn,
              status: 'DISPONIBLE',
            },
          });
        }
      }

      return tx.resource.findUnique({
        where: { id: resource.id },
        include: { serialUnits: true },
      });
    });
  }

  async updateResource(id, data) {
    return prisma.resource.update({
      where: { id: Number(id) },
      data,
      include: { serialUnits: true },
    });
  }

  async softDeleteResource(id) {
    return prisma.$transaction(async (tx) => {
      const resource = await tx.resource.update({
        where: { id: Number(id) },
        data: { active: false },
        include: { serialUnits: true },
      });

      // Si es de tipo SERIE, opcionalmente podemos poner las unidades en BAJA si no están prestadas, o dejarlas
      return resource;
    });
  }

  async updateSerialUnitStatus(unitId, newStatus) {
    return prisma.$transaction(async (tx) => {
      const unit = await tx.serialUnit.findUnique({
        where: { id: Number(unitId) },
        include: { resource: true },
      });

      if (!unit) throw new Error('Unidad con serie no encontrada');

      const oldStatus = unit.status;
      const resource = unit.resource;

      // Actualizar estado de la unidad
      const updatedUnit = await tx.serialUnit.update({
        where: { id: Number(unitId) },
        data: { status: newStatus },
      });

      // Recalcular stock / contadores en el recurso padre si fuera necesario o llevar trazabilidad
      return { updatedUnit, oldStatus, resource };
    });
  }

  async updateQuantityStock(resourceId, sourceStatus, targetStatus, quantity) {
    return prisma.$transaction(async (tx) => {
      const resource = await tx.resource.findUnique({
        where: { id: Number(resourceId) },
      });

      if (!resource) throw new Error('Recurso no encontrado');
      if (resource.type !== 'CANTIDAD') throw new Error('El recurso no es por cantidad');

      let { stockAvailable, stockDamaged, stockMaintenance, stockTotal } = resource;

      // Restar del origen
      if (sourceStatus === 'DISPONIBLE') {
        if (stockAvailable < quantity) throw new Error('Stock disponible insuficiente');
        stockAvailable -= quantity;
      } else if (sourceStatus === 'DANADO') {
        if (stockDamaged < quantity) throw new Error('Stock dañado insuficiente');
        stockDamaged -= quantity;
      } else if (sourceStatus === 'MANTENIMIENTO') {
        if (stockMaintenance < quantity) throw new Error('Stock en mantenimiento insuficiente');
        stockMaintenance -= quantity;
      } else if (sourceStatus === 'PRESTADO') {
        // Asumiendo que se maneja stock prestado indirectamente o vía LoanItems
      }

      // Sumar al destino
      if (targetStatus === 'DISPONIBLE') {
        stockAvailable += quantity;
      } else if (targetStatus === 'DANADO') {
        stockDamaged += quantity;
      } else if (targetStatus === 'MANTENIMIENTO') {
        stockMaintenance += quantity;
      } else if (targetStatus === 'BAJA') {
        stockTotal -= quantity; // Al dar de baja, se reduce el stock total
      }

      const updatedResource = await tx.resource.update({
        where: { id: Number(resourceId) },
        data: {
          stockAvailable,
          stockDamaged,
          stockMaintenance,
          stockTotal: targetStatus === 'BAJA' ? stockTotal : resource.stockTotal,
        },
      });

      return { updatedResource, resource };
    });
  }
}

module.exports = new InventoryRepository();
