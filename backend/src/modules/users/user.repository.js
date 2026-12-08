const prisma = require('../../config/prisma');

class UserRepository {
  async findAll() {
    return prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        active: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  async findById(id) {
    return prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        active: true,
        createdAt: true,
        updatedAt: true,
        passwordHash: true, // Para comprobaciones internas si es necesario, sanitizar en servicio
      },
    });
  }

  async findByEmail(email) {
    return prisma.user.findUnique({
      where: { email },
    });
  }

  async create(data) {
    const created = await prisma.user.create({
      data: {
        name: data.name,
        email: data.email,
        passwordHash: data.passwordHash,
        role: data.role,
        active: data.active !== undefined ? data.active : true,
      },
    });
    return this.sanitize(created);
  }

  async update(id, data) {
    const updated = await prisma.user.update({
      where: { id },
      data,
    });
    return this.sanitize(updated);
  }

  async findTeachersActive() {
    return prisma.user.findMany({
      where: {
        role: 'ROLE_DOCENTE',
        active: true,
      },
      select: {
        id: true,
        name: true,
      },
    });
  }

  sanitize(user) {
    if (!user) return null;
    const { passwordHash, ...rest } = user;
    return rest;
  }
}

module.exports = new UserRepository();
