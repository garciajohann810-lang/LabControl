const prisma = require('../../config/prisma');

class AuthRepository {
  async findByEmail(email) {
    return prisma.user.findUnique({
      where: { email },
    });
  }

  async createUser(data) {
    return prisma.user.create({
      data: {
        name: data.name,
        email: data.email,
        passwordHash: data.passwordHash,
        role: data.role,
        active: true,
      },
    });
  }
}

module.exports = new AuthRepository();
