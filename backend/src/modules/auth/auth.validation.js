const { z } = require('zod');

const registerSchema = z.object({
  name: z.string().min(2, 'El nombre debe tener al menos 2 caracteres').max(100),
  email: z.string().email('Correo electrónico inválido').max(150),
  password: z.string().min(6, 'La contraseña debe tener al menos 6 caracteres'),
  role: z.any().optional(), // Ignorado en el registro público según regla
});

const loginSchema = z.object({
  email: z.string().email('Correo electrónico inválido'),
  password: z.string().min(1, 'La contraseña es requerida'),
});

const adminCreateUserSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email().max(150),
  password: z.string().min(6),
  role: z.enum(['ROLE_ADMIN', 'ROLE_ENCARGADO', 'ROLE_DOCENTE', 'ROLE_ALUMNO']),
  active: z.boolean().optional(),
});

const adminUpdateUserSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  email: z.string().email().max(150).optional(),
  password: z.string().min(6).optional(),
  role: z.enum(['ROLE_ADMIN', 'ROLE_ENCARGADO', 'ROLE_DOCENTE', 'ROLE_ALUMNO']).optional(),
  active: z.boolean().optional(),
});

module.exports = {
  registerSchema,
  loginSchema,
  adminCreateUserSchema,
  adminUpdateUserSchema,
};
