const { z } = require('zod');

const createResourceSchema = z.object({
  name: z.string().min(2, 'El nombre debe tener al menos 2 caracteres').max(150),
  category: z.string().max(100).optional().nullable(),
  description: z.string().optional().nullable(),
  type: z.enum(['SERIE', 'CANTIDAD'], { message: 'El tipo debe ser SERIE o CANTIDAD' }),
  stockTotal: z.number().int().nonnegative().optional(),
  serialNumbers: z.array(z.string().min(1)).optional(),
});

const updateResourceSchema = z.object({
  name: z.string().min(2).max(150).optional(),
  category: z.string().max(100).optional().nullable(),
  description: z.string().optional().nullable(),
  active: z.boolean().optional(),
});

const updateStatusSchema = z.object({
  status: z.enum(['DISPONIBLE', 'PRESTADO', 'DANADO', 'MANTENIMIENTO', 'BAJA'], {
    message: 'Estado inválido',
  }),
  quantity: z.number().int().positive().optional(),
});

module.exports = {
  createResourceSchema,
  updateResourceSchema,
  updateStatusSchema,
};
