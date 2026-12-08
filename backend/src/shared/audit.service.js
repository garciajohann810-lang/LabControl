const prisma = require('../config/prisma');

/**
 * Servicio compartido de auditoría (audit.service.js)
 * Registra acciones en la tabla audit_logs.
 * 
 * @param {Object} data
 * @param {number|null} data.userId - ID del usuario que realiza la acción (opcional)
 * @param {number|null} data.loanId - ID del préstamo asociado (opcional)
 * @param {string} data.action - Acción realizada (ej. CREATE_RESOURCE, UPDATE_STATUS, CREATE_LOAN, etc.)
 * @param {string} data.targetTable - Tabla afectada (ej. resources, serial_units, loans, users)
 * @param {number|null} data.targetId - ID del registro afectado (opcional)
 * @param {string|null} data.previousState - Estado anterior (opcional)
 * @param {string|null} data.newState - Nuevo estado (opcional)
 * @param {string|null} data.details - Detalles adicionales o JSON (opcional)
 * @param {Object} [tx] - Cliente de transacción de Prisma opcional para rollback atómico
 */
const logAudit = async ({
  userId = null,
  loanId = null,
  action,
  targetTable,
  targetId = null,
  previousState = null,
  newState = null,
  details = null,
}, tx = null) => {
  try {
    const client = tx || prisma;
    await client.auditLog.create({
      data: {
        userId: userId ? Number(userId) : null,
        loanId: loanId ? Number(loanId) : null,
        action,
        targetTable,
        targetId: targetId ? Number(targetId) : null,
        previousState: previousState ? String(previousState) : null,
        newState: newState ? String(newState) : null,
        details: details ? (typeof details === 'string' ? details : JSON.stringify(details)) : null,
      },
    });
  } catch (error) {
    // Con cliente tx el fallo de auditoría debe propagarse para revertir toda la transacción.
    if (tx) throw error;
    console.error('Error registrando auditoría:', error);
  }
};

module.exports = {
  logAudit,
};

