const request = require('supertest');
const app = require('../../src/app');
const prisma = require('../../src/config/prisma');

const PASSWORD = 'LabControl2026*';
const futureDate = () => new Date(Date.now() + 86400000).toISOString();

/**
 * Contexto compartido para las pruebas de DELIV-01 / DELIV-02.
 * La BD de pruebas es persistente, por lo que cada escenario crea sus propios
 * recursos y su propio alumno (RN-03 limita a 2 solicitudes activas por alumno).
 */
const createContext = () => {
  const ctx = {
    app,
    prisma,
    adminToken: null,
    encargadoToken: null,
    docenteToken: null,
    teacherId: null,
    createdResourceIds: [],
    counter: 0,
  };

  ctx.login = async (email) => {
    const res = await request(app).post('/api/auth/login').send({ email, password: PASSWORD });
    return res.body;
  };

  ctx.init = async () => {
    ctx.adminToken = (await ctx.login('admin@labcontrol.com')).token;
    ctx.encargadoToken = (await ctx.login('encargado@labcontrol.com')).token;
    const docente = await ctx.login('juan.perez@labcontrol.com');
    ctx.docenteToken = docente.token;
    ctx.teacherId = docente.user.id;
  };

  ctx.cleanup = async () => {
    if (ctx.createdResourceIds.length > 0) {
      await prisma.resource.updateMany({
        where: { id: { in: ctx.createdResourceIds } },
        data: { active: false },
      });
    }
    await prisma.$disconnect();
  };

  ctx.newStudent = async () => {
    ctx.counter += 1;
    const email = `deliv.alumno.${Date.now()}.${ctx.counter}@labcontrol.com`;
    await request(app).post('/api/auth/register').send({ name: 'Alumno Deliv Test', email, password: PASSWORD });
    const body = await ctx.login(email);
    return { token: body.token, id: body.user.id };
  };

  ctx.createSerieResource = async (units = 1) => {
    ctx.counter += 1;
    const serialNumbers = Array.from({ length: units }, (_, i) => `DLV-${Date.now()}-${ctx.counter}-${i}`);
    const res = await request(app)
      .post('/api/inventory')
      .set('Authorization', `Bearer ${ctx.adminToken}`)
      .send({ name: 'Equipo Serie Deliv Test', type: 'SERIE', serialNumbers });
    expect(res.statusCode).toEqual(201);
    ctx.createdResourceIds.push(res.body.data.id);
    return prisma.resource.findUnique({ where: { id: res.body.data.id }, include: { serialUnits: true } });
  };

  ctx.createCantidadResource = async (stockTotal) => {
    const res = await request(app)
      .post('/api/inventory')
      .set('Authorization', `Bearer ${ctx.adminToken}`)
      .send({ name: 'Insumo Cantidad Deliv Test', type: 'CANTIDAD', stockTotal });
    expect(res.statusCode).toEqual(201);
    ctx.createdResourceIds.push(res.body.data.id);
    return prisma.resource.findUnique({ where: { id: res.body.data.id } });
  };

  // Crea la solicitud (alumno) sin aprobar
  ctx.createPendingLoan = async (student, items) => {
    const res = await request(app)
      .post('/api/loans')
      .set('Authorization', `Bearer ${student.token}`)
      .send({ teacherId: ctx.teacherId, scheduledAt: futureDate(), items });
    expect(res.statusCode).toEqual(201);
    return prisma.loan.findUnique({ where: { id: res.body.data.id }, include: { loanItems: true } });
  };

  // Crea la solicitud y la aprueba (docente)
  ctx.createApprovedLoan = async (student, items) => {
    const loan = await ctx.createPendingLoan(student, items);
    const res = await request(app)
      .patch(`/api/loans/${loan.id}/resolve`)
      .set('Authorization', `Bearer ${ctx.docenteToken}`)
      .send({ action: 'APROBAR' });
    expect(res.statusCode).toEqual(200);
    return loan;
  };

  ctx.deliver = (loanId, items, token) =>
    request(app)
      .post(`/api/loans/${loanId}/deliver`)
      .set('Authorization', `Bearer ${token || ctx.encargadoToken}`)
      .send({ items });

  ctx.giveBack = (loanId, items, token) =>
    request(app)
      .post(`/api/loans/${loanId}/return`)
      .set('Authorization', `Bearer ${token || ctx.encargadoToken}`)
      .send({ items });

  ctx.audit = (loanId, action) => prisma.auditLog.findMany({ where: { loanId, action } });

  // Simula retraso respecto a scheduledAt (la validación impide crearlo en el pasado)
  ctx.setScheduledMinutesAgo = (loanId, minutes) =>
    prisma.loan.update({
      where: { id: loanId },
      data: { scheduledAt: new Date(Date.now() - minutes * 60 * 1000) },
    });

  return ctx;
};

module.exports = { createContext };
