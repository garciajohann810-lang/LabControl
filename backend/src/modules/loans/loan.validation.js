const { z } = require('zod');

const createLoanSchema = z.object({
  teacherId: z.number().int().positive('Debe seleccionar un docente válido'),
  scheduledAt: z.string().refine((val) => !isNaN(Date.parse(val)) && new Date(val) > new Date(), {
    message: 'La fecha y hora acordada (scheduledAt) debe ser futura',
  }),
  items: z.array(
    z.object({
      resourceId: z.number().int().positive(),
      quantity: z.number().int().positive().default(1),
    })
  ).min(1, 'Debe incluir al menos un recurso en la solicitud'),
});

const resolveLoanSchema = z.object({
  action: z.enum(['APROBAR', 'RECHAZAR'], { message: 'Acción inválida: debe ser APROBAR o RECHAZAR' }),
});

const deliverLoanSchema = z.object({
  items: z.array(
    z.object({
      loanItemId: z.number().int().positive(),
      serialUnitId: z.number().int().positive().optional(), // Requerido si el recurso es SERIE
    })
  ).min(1, 'Debe especificar los ítems a entregar'),
});

const returnLoanSchema = z.object({
  items: z.array(
    z.object({
      loanItemId: z.number().int().positive(),
      damaged: z.boolean().default(false),
      damagedQuantity: z.number().int().nonnegative().default(0), // Para recursos por cantidad con daño parcial
      incidentDescription: z.string().optional().nullable(),
    })
  ).min(1, 'Debe especificar los ítems a devolver'),
});

module.exports = {
  createLoanSchema,
  resolveLoanSchema,
  deliverLoanSchema,
  returnLoanSchema,
};

