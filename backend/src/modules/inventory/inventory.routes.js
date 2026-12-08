const { Router } = require('express');
const inventoryController = require('./inventory.controller');
const { authenticate, authorize } = require('../../middleware/auth.middleware');

const router = Router();

// Consulta con disponibilidad para todos los roles autenticados
router.get('/', authenticate, inventoryController.getAllResources);
router.get('/:id', authenticate, inventoryController.getResourceById);

// CRUD y baja lógica solo ROLE_ADMIN
router.post('/', authenticate, authorize('ROLE_ADMIN'), inventoryController.createResource);
router.put('/:id', authenticate, authorize('ROLE_ADMIN'), inventoryController.updateResource);
router.delete('/:id', authenticate, authorize('ROLE_ADMIN'), inventoryController.softDeleteResource);

// INV-02: Transiciones de estado (ROLE_ENCARGADO o ROLE_ADMIN)
router.patch('/:id/status', authenticate, authorize('ROLE_ENCARGADO', 'ROLE_ADMIN'), inventoryController.transitionStatus);

module.exports = router;
