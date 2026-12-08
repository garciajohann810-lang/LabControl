const loanService = require('./loan.service');
const { createLoanSchema, resolveLoanSchema, deliverLoanSchema, returnLoanSchema } = require('./loan.validation');

class LoanController {
  async createLoan(req, res, next) {
    try {
      const validation = createLoanSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({
          success: false,
          message: 'Error de validación',
          errors: validation.error.format(),
        });
      }

      const loan = await loanService.createLoan(req.user.userId, validation.data);
      return res.status(201).json({
        success: true,
        message: 'Solicitud de préstamo creada exitosamente',
        data: loan,
      });
    } catch (error) {
      next(error);
    }
  }

  async cancelLoan(req, res, next) {
    try {
      const loan = await loanService.cancelLoan(req.params.id, req.user);
      return res.status(200).json({
        success: true,
        message: 'Solicitud cancelada exitosamente',
        data: loan,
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

  async resolveLoan(req, res, next) {
    try {
      const validation = resolveLoanSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({
          success: false,
          message: 'Error de validación',
          errors: validation.error.format(),
        });
      }

      const loan = await loanService.resolveLoan(req.params.id, validation.data.action, req.user);
      return res.status(200).json({
        success: true,
        message: `Solicitud ${validation.data.action.toLowerCase()}da exitosamente`,
        data: loan,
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

  async deliverLoan(req, res, next) {
    try {
      const validation = deliverLoanSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({
          success: false,
          message: 'Error de validación',
          errors: validation.error.format(),
        });
      }

      const loan = await loanService.deliverLoan(req.params.id, validation.data, req.user);
      return res.status(200).json({
        success: true,
        message: 'Entrega registrada exitosamente (estado ENTREGADA)',
        data: loan,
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

  async returnLoan(req, res, next) {
    try {
      const validation = returnLoanSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({
          success: false,
          message: 'Error de validación',
          errors: validation.error.format(),
        });
      }

      const loan = await loanService.returnLoan(req.params.id, validation.data, req.user);
      return res.status(200).json({
        success: true,
        message: 'Devolución registrada exitosamente (estado DEVUELTA)',
        data: loan,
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

  async getLoans(req, res, next) {
    try {
      const loans = await loanService.getLoansByUser(req.user);
      return res.status(200).json({
        success: true,
        data: loans,
      });
    } catch (error) {
      next(error);
    }
  }

  async getLoanById(req, res, next) {
    try {
      const loan = await loanService.getLoanById(req.params.id, req.user);
      return res.status(200).json({
        success: true,
        message: 'Préstamo obtenido exitosamente',
        data: loan,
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

module.exports = new LoanController();

