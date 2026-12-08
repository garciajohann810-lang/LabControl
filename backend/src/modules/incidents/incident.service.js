const incidentRepository = require('./incident.repository');
const { logAudit } = require('../../shared/audit.service');

class IncidentService {
  /**
   * DELIV-02: registra una incidencia (daño) asociada a una devolución.
   * Se ejecuta con el cliente de transacción `tx` de la devolución para que la
   * incidencia y su traza en audit_logs sean atómicas con el resto de la devolución.
   */
  async registerIncident({ loanId, resourceId, serialUnitId = null, quantity = 1, description }, user, tx) {
    const incident = await incidentRepository.create(
      {
        loanId: Number(loanId),
        resourceId: Number(resourceId),
        serialUnitId: serialUnitId ? Number(serialUnitId) : null,
        quantity: Number(quantity),
        reportedById: Number(user.userId),
        description,
      },
      tx
    );

    await logAudit(
      {
        userId: user.userId,
        loanId,
        action: 'CREATE_INCIDENT',
        targetTable: 'incidents',
        targetId: incident.id,
        previousState: null,
        newState: 'DANADO',
        details: JSON.stringify({ resourceId, serialUnitId, quantity, description }),
      },
      tx
    );

    return incident;
  }

  async getIncidents(query = {}) {
    if (query.loanId) {
      return incidentRepository.findByLoan(query.loanId);
    }
    return incidentRepository.findAll();
  }

  async getIncidentById(incidentId) {
    const incident = await incidentRepository.findById(incidentId);
    if (!incident) {
      const error = new Error('Incidencia no encontrada');
      error.statusCode = 404;
      throw error;
    }
    return incident;
  }
}

module.exports = new IncidentService();
