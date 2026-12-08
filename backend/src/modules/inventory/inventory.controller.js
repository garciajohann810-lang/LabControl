const inventoryService = require('./inventory.service');
const {
  createResourceSchema,
  updateResourceSchema,
  updateStatusSchema,
} = require('./inventory.validation');

class InventoryController {
  async getAllResources(req, res, next) {
    try {
      const includeInactive = req.query.includeInactive === 'true' && req.user?.role === 'ROLE_ADMIN';
      const resources = await inventoryService.getAllResources(includeInactive);
      return res.status(200).json({
        success: true,
        data: resources,
      });
    } catch (error) {
      next(error);
    }
  }

  async getResourceById(req, res, next) {
    try {
      const resource = await inventoryService.getResourceById(req.params.id);
      return res.status(200).json({
        success: true,
        data: resource,
      });
    } catch (error) {
      next(error);
    }
  }

  async createResource(req, res, next) {
    try {
      const validation = createResourceSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({
          success: false,
          message: 'Error de validación',
          errors: validation.error.format(),
        });
      }

      const resource = await inventoryService.createResource(validation.data, req.user.userId);
      return res.status(201).json({
        success: true,
        message: 'Recurso creado exitosamente',
        data: resource,
      });
    } catch (error) {
      next(error);
    }
  }

  async updateResource(req, res, next) {
    try {
      const validation = updateResourceSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({
          success: false,
          message: 'Error de validación',
          errors: validation.error.format(),
        });
      }

      const resource = await inventoryService.updateResource(req.params.id, validation.data, req.user.userId);
      return res.status(200).json({
        success: true,
        message: 'Recurso actualizado exitosamente',
        data: resource,
      });
    } catch (error) {
      next(error);
    }
  }

  async softDeleteResource(req, res, next) {
    try {
      const resource = await inventoryService.softDeleteResource(req.params.id, req.user.userId);
      return res.status(200).json({
        success: true,
        message: 'Recurso dado de baja lógicamente exitosamente',
        data: resource,
      });
    } catch (error) {
      next(error);
    }
  }

  async transitionStatus(req, res, next) {
    try {
      const validation = updateStatusSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({
          success: false,
          message: 'Error de validación',
          errors: validation.error.format(),
        });
      }

      const payload = {
        ...validation.data,
        serialUnitId: req.body.serialUnitId,
        sourceStatus: req.body.sourceStatus,
      };

      const result = await inventoryService.transitionStatus(req.params.id, payload, req.user);
      return res.status(200).json({
        success: true,
        message: 'Estado actualizado exitosamente',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new InventoryController();
