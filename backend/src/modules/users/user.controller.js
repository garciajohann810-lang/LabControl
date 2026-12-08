const userService = require('./user.service');
const { adminCreateUserSchema, adminUpdateUserSchema } = require('../auth/auth.validation');

class UserController {
  async getAllUsers(req, res, next) {
    try {
      const users = await userService.getAllUsers();
      return res.status(200).json({
        success: true,
        data: users,
      });
    } catch (error) {
      next(error);
    }
  }

  async createUser(req, res, next) {
    try {
      const validated = adminCreateUserSchema.parse(req.body);
      const user = await userService.createUserByAdmin(validated);
      return res.status(201).json({
        success: true,
        message: 'Usuario creado exitosamente por administrador',
        data: user,
      });
    } catch (error) {
      if (error.name === 'ZodError') {
        return res.status(400).json({ success: false, message: 'Error de validación', errors: error.errors });
      }
      if (error.status) {
        return res.status(error.status).json({ success: false, message: error.message });
      }
      next(error);
    }
  }

  async updateUser(req, res, next) {
    try {
      const targetUserId = parseInt(req.params.id, 10);
      const validated = adminUpdateUserSchema.parse(req.body);
      const updated = await userService.updateUserByAdmin(req.user.userId, targetUserId, validated);
      return res.status(200).json({
        success: true,
        message: 'Usuario actualizado exitosamente',
        data: updated,
      });
    } catch (error) {
      if (error.name === 'ZodError') {
        return res.status(400).json({ success: false, message: 'Error de validación', errors: error.errors });
      }
      if (error.status) {
        return res.status(error.status).json({ success: false, message: error.message });
      }
      next(error);
    }
  }

  async getTeachers(req, res, next) {
    try {
      const teachers = await userService.getTeachersActive();
      return res.status(200).json({
        success: true,
        data: teachers,
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new UserController();
