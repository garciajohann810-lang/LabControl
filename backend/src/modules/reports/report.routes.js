const { Router } = require('express');
const reportController = require('./report.controller');
const { authenticate, authorize } = require('../../middleware/auth.middleware');

const router = Router();

// REP-01: Historial y reportes por rol
// - Alumno: ve su propio historial
// - Docente: ve el historial dirigido a él
// - Encargado y Administrador: ven el historial general, préstamos activos y reportes de uso
router.get('/', authenticate, reportController.getReports);

module.exports = router;
