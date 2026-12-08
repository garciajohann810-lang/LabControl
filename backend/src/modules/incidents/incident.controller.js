const incidentService = require('./incident.service');

class IncidentController {
  async getIncidents(req, res, next) {
    try {
      const incidents = await incidentService.getIncidents(req.query);
      return res.status(200).json({
        success: true,
        data: incidents,
      });
    } catch (error) {
      next(error);
    }
  }

  async getIncidentById(req, res, next) {
    try {
      const incident = await incidentService.getIncidentById(req.params.id);
      return res.status(200).json({
        success: true,
        message: 'Incidencia obtenida exitosamente',
        data: incident,
      });
    } catch (error) {
      if (error.statusCode) {
        return res.status(error.statusCode).json({
          success: false,
          message: error.message,
        });
      }
      next(error);
    }
  }
}

module.exports = new IncidentController();
