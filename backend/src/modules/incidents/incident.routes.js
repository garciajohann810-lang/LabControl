const { Router } = require('express');
const incidentController = require('./incident.controller');
const { authenticate, authorize } = require('../../middleware/auth.middleware');

const router = Router();

// DELIV-02: Consultar incidencias (ROLE_ENCARGADO o ROLE_ADMIN). Filtro opcional ?loanId=
router.get('/', authenticate, authorize('ROLE_ENCARGADO', 'ROLE_ADMIN'), incidentController.getIncidents);
router.get('/:id', authenticate, authorize('ROLE_ENCARGADO', 'ROLE_ADMIN'), incidentController.getIncidentById);

module.exports = router;
