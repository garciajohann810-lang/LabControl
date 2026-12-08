const { Router } = require('express');
const userController = require('./user.controller');
const { authenticate, authorize } = require('../../middleware/auth.middleware');

const router = Router();

// USER-02: GET /api/users/teachers para cualquier usuario autenticado, solo docentes activos (id y nombre)
router.get('/teachers', authenticate, userController.getTeachers);

// USER-01: Solo ROLE_ADMIN
router.get('/', authenticate, authorize('ROLE_ADMIN'), userController.getAllUsers);
router.post('/', authenticate, authorize('ROLE_ADMIN'), userController.createUser);
router.put('/:id', authenticate, authorize('ROLE_ADMIN'), userController.updateUser);

module.exports = router;
