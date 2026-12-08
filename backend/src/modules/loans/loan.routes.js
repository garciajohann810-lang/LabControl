const { Router } = require('express');
const loanController = require('./loan.controller');
const { authenticate, authorize } = require('../../middleware/auth.middleware');

const router = Router();

// LOAN-01: Crear solicitud (solo Alumno o Admin)
router.post('/', authenticate, authorize('ROLE_ALUMNO', 'ROLE_ADMIN'), loanController.createLoan);

// LOAN-02: Listar y ver préstamos (según rol)
router.get('/', authenticate, loanController.getLoans);
router.get('/:id', authenticate, loanController.getLoanById);

// LOAN-02: Cancelar solicitud (Alumno o Admin)
router.patch('/:id/cancel', authenticate, authorize('ROLE_ALUMNO', 'ROLE_ADMIN'), loanController.cancelLoan);

// LOAN-02: Aprobar o Rechazar solicitud (Docente o Admin)
router.patch('/:id/resolve', authenticate, authorize('ROLE_DOCENTE', 'ROLE_ADMIN'), loanController.resolveLoan);

module.exports = router;
