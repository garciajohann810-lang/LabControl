const reportRepository = require('./report.repository');

class ReportService {
  async getReports(user, query) {
    const role = user.role;
    const userId = user.userId;

    if (role === 'ROLE_ALUMNO') {
      const loans = await reportRepository.getLoansByStudent(userId);
      const auditLogs = await reportRepository.getAuditLogsByStudent(userId);
      return {
        role,
        scope: 'personal',
        loans,
        auditLogs,
      };
    } else if (role === 'ROLE_DOCENTE') {
      const loans = await reportRepository.getLoansByTeacher(userId);
      const auditLogs = await reportRepository.getAuditLogsByTeacher(userId);
      return {
        role,
        scope: 'directed',
        loans,
        auditLogs,
      };
    } else if (role === 'ROLE_ENCARGADO' || role === 'ROLE_ADMIN') {
      const type = query.type || 'all'; // 'all', 'active', 'usage', 'incidents'
      
      const generalLoans = await reportRepository.getAllLoans();
      const activeLoans = await reportRepository.getActiveLoans();
      const auditLogs = await reportRepository.getAllAuditLogs();
      const usageStats = await reportRepository.getUsageStats();
      const incidents = await reportRepository.getAllIncidents();

      return {
        role,
        scope: 'general',
        filterType: type,
        summary: {
          totalLoans: generalLoans.length,
          activeLoansCount: activeLoans.length,
          totalIncidentsCount: incidents.length,
        },
        loans: type === 'active' ? activeLoans : generalLoans,
        activeLoans,
        auditLogs,
        usageStats,
        incidents,
      };
    } else {
      const error = new Error('No autorizado para consultar reportes');
      error.statusCode = 403;
      throw error;
    }
  }
}

module.exports = new ReportService();
