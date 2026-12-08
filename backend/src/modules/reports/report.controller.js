const reportService = require('./report.service');

class ReportController {
  async getReports(req, res, next) {
    try {
      const data = await reportService.getReports(req.user, req.query);
      res.status(200).json({
        success: true,
        data,
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new ReportController();
