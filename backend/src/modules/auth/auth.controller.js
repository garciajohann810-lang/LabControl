const authService = require('./auth.service');
const { registerSchema, loginSchema } = require('./auth.validation');

class AuthController {
  async register(req, res, next) {
    try {
      const validatedData = registerSchema.parse(req.body);
      const result = await authService.register(validatedData);
      return res.status(201).json({
        success: true,
        message: 'Usuario registrado exitosamente',
        ...result,
      });
    } catch (error) {
      if (error.name === 'ZodError') {
        return res.status(400).json({
          success: false,
          message: 'Error de validación',
          errors: error.errors,
        });
      }
      if (error.status) {
        return res.status(error.status).json({
          success: false,
          message: error.message,
        });
      }
      next(error);
    }
  }

  async login(req, res, next) {
    try {
      const validatedData = loginSchema.parse(req.body);
      const result = await authService.login(validatedData.email, validatedData.password);
      return res.status(200).json({
        success: true,
        message: 'Inicio de sesión exitoso',
        ...result,
      });
    } catch (error) {
      if (error.name === 'ZodError') {
        return res.status(400).json({
          success: false,
          message: 'Error de validación',
          errors: error.errors,
        });
      }
      if (error.status) {
        return res.status(error.status).json({
          success: false,
          message: error.message,
        });
      }
      next(error);
    }
  }
}

module.exports = new AuthController();
