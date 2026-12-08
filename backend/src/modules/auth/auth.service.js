const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const authRepository = require('./auth.repository');
const { Role } = require('@prisma/client');

class AuthService {
  async register(data) {
    // Registro público: siempre ROLE_ALUMNO, ignora cualquier rol enviado
    const existing = await authRepository.findByEmail(data.email);
    if (existing) {
      throw { status: 400, message: 'El correo electrónico ya está registrado' };
    }

    const passwordHash = await bcrypt.hash(data.password, 10);
    const user = await authRepository.createUser({
      name: data.name,
      email: data.email,
      passwordHash,
      role: Role.ROLE_ALUMNO,
    });

    const token = this.generateToken(user);
    return {
      token,
      user: this.sanitizeUser(user),
    };
  }

  async login(email, password) {
    const user = await authRepository.findByEmail(email);
    
    // Mismo mensaje de error para correo o contraseña incorrectos, y rechazar active=false
    const invalidCredentialsError = { status: 401, message: 'Correo o contraseña incorrectos' };

    if (!user) {
      throw invalidCredentialsError;
    }

    if (!user.active) {
      throw invalidCredentialsError;
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      throw invalidCredentialsError;
    }

    const token = this.generateToken(user);
    return {
      token,
      user: this.sanitizeUser(user),
    };
  }

  generateToken(user) {
    const payload = {
      userId: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
    };
    const secret = process.env.JWT_SECRET;
    const expiresIn = process.env.JWT_EXPIRES_IN || '8h';
    return jwt.sign(payload, secret, { expiresIn });
  }

  sanitizeUser(user) {
    const { passwordHash, ...rest } = user;
    return rest;
  }
}

module.exports = new AuthService();
