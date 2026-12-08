const bcrypt = require('bcryptjs');
const userRepository = require('./user.repository');

class UserService {
  async getAllUsers() {
    const users = await userRepository.findAll();
    return users;
  }

  async createUserByAdmin(data) {
    const existing = await userRepository.findByEmail(data.email);
    if (existing) {
      throw { status: 400, message: 'El correo electrónico ya está registrado' };
    }

    const passwordHash = await bcrypt.hash(data.password, 10);
    const user = await userRepository.create({
      name: data.name,
      email: data.email,
      passwordHash,
      role: data.role,
      active: data.active,
    });
    return user;
  }

  async updateUserByAdmin(adminUserId, targetUserId, data) {
    const targetUser = await userRepository.findById(targetUserId);
    if (!targetUser) {
      throw { status: 404, message: 'Usuario no encontrado' };
    }

    // Regla: Un admin no puede darse de baja ni quitarse el rol a sí mismo
    if (adminUserId === targetUserId) {
      if (data.active === false) {
        throw { status: 400, message: 'Un administrador no puede darse de baja a sí mismo' };
      }
      if (data.role && data.role !== 'ROLE_ADMIN') {
        throw { status: 400, message: 'Un administrador no puede quitarse el rol de admin a sí mismo' };
      }
    }

    const updateData = {};
    if (data.name) updateData.name = data.name;
    if (data.email) {
      const existing = await userRepository.findByEmail(data.email);
      if (existing && existing.id !== targetUserId) {
        throw { status: 400, message: 'El correo electrónico ya está en uso por otro usuario' };
      }
      updateData.email = data.email;
    }
    if (data.password) {
      updateData.passwordHash = await bcrypt.hash(data.password, 10);
    }
    if (data.role) updateData.role = data.role;
    if (data.active !== undefined) updateData.active = data.active;

    const updated = await userRepository.update(targetUserId, updateData);
    return userRepository.sanitize(updated);
  }

  async getTeachersActive() {
    return userRepository.findTeachersActive();
  }
}

module.exports = new UserService();
