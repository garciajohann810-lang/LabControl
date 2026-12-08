const inventoryRepository = require('./inventory.repository');
const { logAudit } = require('../../shared/audit.service');

class InventoryService {
  async getAllResources(includeInactive = false) {
    return inventoryRepository.findAll(includeInactive);
  }

  async getResourceById(id) {
    const resource = await inventoryRepository.findById(id);
    if (!resource) throw new Error('Recurso no encontrado');
    return resource;
  }

  async createResource(data, userId) {
    const resource = await inventoryRepository.createResource(data);
    
    await logAudit({
      userId,
      action: 'CREATE_RESOURCE',
      targetTable: 'resources',
      targetId: resource.id,
      newState: 'ACTIVE',
      details: JSON.stringify({ name: resource.name, type: resource.type }),
    });

    return resource;
  }

  async updateResource(id, data, userId) {
    const existing = await inventoryRepository.findById(id);
    if (!existing) throw new Error('Recurso no encontrado');

    const resource = await inventoryRepository.updateResource(id, data);

    await logAudit({
      userId,
      action: 'UPDATE_RESOURCE',
      targetTable: 'resources',
      targetId: resource.id,
      details: JSON.stringify(data),
    });

    return resource;
  }

  async softDeleteResource(id, userId) {
    const existing = await inventoryRepository.findById(id);
    if (!existing) throw new Error('Recurso no encontrado');

    const resource = await inventoryRepository.softDeleteResource(id);

    await logAudit({
      userId,
      action: 'SOFT_DELETE_RESOURCE',
      targetTable: 'resources',
      targetId: resource.id,
      previousState: 'ACTIVE',
      newState: 'INACTIVE',
    });

    return resource;
  }

  // INV-02: Transiciones de estado (DANADO <-> MANTENIMIENTO, BAJA)
  async transitionStatus(id, payload, user) {
    const { status: targetStatus, quantity } = payload;
    const isSerie = !quantity || quantity === 1;

    if (user.role !== 'ROLE_ENCARGADO' && user.role !== 'ROLE_ADMIN') {
      throw new Error('No autorizado para cambiar estados de inventario');
    }

    if (targetStatus === 'BAJA' && user.role !== 'ROLE_ADMIN') {
      throw new Error('Solo el administrador puede dar de baja recursos o unidades');
    }

    const resource = await inventoryRepository.findById(id);
    if (!resource) throw new Error('Recurso no encontrado');

    if (resource.type === 'SERIE') {
      const serialUnitId = payload.serialUnitId;
      if (!serialUnitId) throw new Error('Se requiere serialUnitId para recursos con serie');

      const unit = await inventoryRepository.findSerialUnitById(serialUnitId);
      if (!unit) throw new Error('Unidad con serie no encontrada');

      if (unit.status === 'PRESTADO' && targetStatus === 'BAJA') {
        throw new Error('No se puede dar de baja una unidad que se encuentra PRESTADA');
      }

      if (unit.status === 'PRESTADO') {
        throw new Error('No se puede cambiar el estado de una unidad prestada directamente');
      }

      const validTransitions = {
        DANADO: ['MANTENIMIENTO', 'BAJA', 'DISPONIBLE'],
        MANTENIMIENTO: ['DISPONIBLE', 'BAJA', 'DANADO'],
        DISPONIBLE: ['DANADO', 'MANTENIMIENTO', 'BAJA'],
        PRESTADO: []
      };

      const allowed = validTransitions[unit.status] || [];
      if (!allowed.includes(targetStatus)) {
        throw new Error(`Transición no permitida de ${unit.status} a ${targetStatus}`);
      }

      const { updatedUnit, oldStatus } = await inventoryRepository.updateSerialUnitStatus(serialUnitId, targetStatus);

      await logAudit({
        userId: user.userId,
        action: 'UPDATE_SERIAL_UNIT_STATUS',
        targetTable: 'serial_units',
        targetId: updatedUnit.id,
        previousState: oldStatus,
        newState: targetStatus,
      });

      return updatedUnit;
    } else {
      const sourceStatus = payload.sourceStatus;
      if (!sourceStatus) throw new Error('Se requiere sourceStatus para recursos por cantidad');

      if (sourceStatus === 'PRESTADO' && targetStatus === 'BAJA') {
        throw new Error('No se puede dar de baja stock prestado');
      }

      const qty = Number(quantity || 1);

      const { updatedResource } = await inventoryRepository.updateQuantityStock(
        id,
        sourceStatus,
        targetStatus,
        qty
      );

      await logAudit({
        userId: user.userId,
        action: 'UPDATE_QUANTITY_STOCK',
        targetTable: 'resources',
        targetId: updatedResource.id,
        previousState: sourceStatus,
        newState: targetStatus,
        details: JSON.stringify({ quantity: qty }),
      });

      return updatedResource;
    }
  }
}

module.exports = new InventoryService();
