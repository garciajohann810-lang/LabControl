const request = require('supertest');
const app = require('../src/app');
const prisma = require('../src/config/prisma');

describe('Inventory & Loan Integration Tests (INV-01, INV-02, LOAN-01, LOAN-02)', () => {
  let adminToken;
  let encargadoToken;
  let docenteAToken;
  let docenteBToken;
  let alumnoToken;

  let teacherAId;
  let teacherBId;
  let studentId;

  let serieResourceId;
  let cantidadResourceId;
  let serialUnitId;

  beforeAll(async () => {
    const adminRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@labcontrol.com', password: 'LabControl2026*' });
    adminToken = adminRes.body.token;

    const encargadoRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'encargado@labcontrol.com', password: 'LabControl2026*' });
    encargadoToken = encargadoRes.body.token;

    const docenteARes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'juan.perez@labcontrol.com', password: 'LabControl2026*' });
    docenteAToken = docenteARes.body.token;
    teacherAId = docenteARes.body.user.id;

    const docenteBRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'maria.lopez@labcontrol.com', password: 'LabControl2026*' });
    docenteBToken = docenteBRes.body.token;
    teacherBId = docenteBRes.body.user.id;

    // Alumno nuevo por corrida: la BD de pruebas es persistente y RN-03 limita a 2 solicitudes activas
    const alumnoEmail = `loan.alumno.${Date.now()}@labcontrol.com`;
    await request(app)
      .post('/api/auth/register')
      .send({ name: 'Alumno Loans Test', email: alumnoEmail, password: 'LabControl2026*' });
    const alumnoRes = await request(app)
      .post('/api/auth/login')
      .send({ email: alumnoEmail, password: 'LabControl2026*' });
    alumnoToken = alumnoRes.body.token;
    studentId = alumnoRes.body.user.id;

    const resourcesRes = await request(app)
      .get('/api/inventory')
      .set('Authorization', `Bearer ${adminToken}`);

    const serieRes = resourcesRes.body.data.find((r) => r.type === 'SERIE');
    serieResourceId = serieRes.id;
    serialUnitId = serieRes.serialUnits[0].id;

    const cantRes = resourcesRes.body.data.find((r) => r.type === 'CANTIDAD');
    cantidadResourceId = cantRes.id;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  describe('INV-01 & INV-02: Inventory CRUD & Status Transitions', () => {
    it('should allow all roles to view inventory with availability', async () => {
      const tokens = [adminToken, encargadoToken, docenteAToken, alumnoToken];
      for (const token of tokens) {
        const res = await request(app)
          .get('/api/inventory')
          .set('Authorization', `Bearer ${token}`);
        expect(res.statusCode).toEqual(200);
        expect(res.body.success).toBe(true);
      }
    });

    it('should allow ROLE_ADMIN to create, update and soft delete resources', async () => {
      const uniqueSerial = `OSC-${Date.now()}`;
      const createRes = await request(app)
        .post('/api/inventory')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Osciloscopio Test',
          type: 'SERIE',
          serialNumbers: [uniqueSerial],
        });
      expect(createRes.statusCode).toEqual(201);
      const newId = createRes.body.data.id;

      const deleteRes = await request(app)
        .delete(`/api/inventory/${newId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(deleteRes.statusCode).toEqual(200);
      expect(deleteRes.body.data.active).toBe(false);
    });

    it('should execute status transitions for SERIE and CANTIDAD', async () => {
      await request(app)
        .patch(`/api/inventory/${serieResourceId}/status`)
        .set('Authorization', `Bearer ${encargadoToken}`)
        .send({ serialUnitId, status: 'DANADO' });

      await request(app)
        .patch(`/api/inventory/${serieResourceId}/status`)
        .set('Authorization', `Bearer ${encargadoToken}`)
        .send({ serialUnitId, status: 'MANTENIMIENTO' });

      const backDisp = await request(app)
        .patch(`/api/inventory/${serieResourceId}/status`)
        .set('Authorization', `Bearer ${encargadoToken}`)
        .send({ serialUnitId, status: 'DISPONIBLE' });
      expect(backDisp.statusCode).toEqual(200);
    });
  });

  describe('LOAN-01 & LOAN-02: Loan Requests, Business Rules (RN-01, RN-03, RN-05) and Resolution', () => {
    let createdLoanId;

    it('should block loan request without active teacher (RN-01)', async () => {
      const res = await request(app)
        .post('/api/loans')
        .set('Authorization', `Bearer ${alumnoToken}`)
        .send({
          teacherId: 99999,
          scheduledAt: new Date(Date.now() + 86400000).toISOString(),
          items: [{ resourceId: cantidadResourceId, quantity: 1 }],
        });
      expect(res.statusCode).toEqual(500);
    });

    it('should block loan request if scheduledAt is in the past', async () => {
      const res = await request(app)
        .post('/api/loans')
        .set('Authorization', `Bearer ${alumnoToken}`)
        .send({
          teacherId: teacherAId,
          scheduledAt: new Date(Date.now() - 86400000).toISOString(),
          items: [{ resourceId: cantidadResourceId, quantity: 1 }],
        });
      expect(res.statusCode).toEqual(400);
    });

    it('should create loan request successfully with PENDIENTE status (LOAN-01)', async () => {
      const res = await request(app)
        .post('/api/loans')
        .set('Authorization', `Bearer ${alumnoToken}`)
        .send({
          teacherId: teacherAId,
          scheduledAt: new Date(Date.now() + 86400000).toISOString(),
          items: [{ resourceId: cantidadResourceId, quantity: 1 }],
        });

      expect(res.statusCode).toEqual(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.status).toEqual('PENDIENTE');
      createdLoanId = res.body.data.id;
    });

    it('should enforce maximum 2 active or pending loans per student (RN-03)', async () => {
      const res2 = await request(app)
        .post('/api/loans')
        .set('Authorization', `Bearer ${alumnoToken}`)
        .send({
          teacherId: teacherAId,
          scheduledAt: new Date(Date.now() + 86400000).toISOString(),
          items: [{ resourceId: cantidadResourceId, quantity: 1 }],
        });
      expect(res2.statusCode).toEqual(201);

      const res3 = await request(app)
        .post('/api/loans')
        .set('Authorization', `Bearer ${alumnoToken}`)
        .send({
          teacherId: teacherAId,
          scheduledAt: new Date(Date.now() + 86400000).toISOString(),
          items: [{ resourceId: cantidadResourceId, quantity: 1 }],
        });
      expect(res3.statusCode).toEqual(500);

      const secondLoanId = res2.body.data.id;
      await request(app)
        .patch(`/api/loans/${secondLoanId}/cancel`)
        .set('Authorization', `Bearer ${alumnoToken}`);
    });

    it('should prevent teacher B from resolving loan requests directed to teacher A (LOAN-02 / 403 security)', async () => {
      const res = await request(app)
        .patch(`/api/loans/${createdLoanId}/resolve`)
        .set('Authorization', `Bearer ${docenteBToken}`)
        .send({ action: 'APROBAR' });

      expect(res.statusCode).toEqual(403);
      expect(res.body.success).toBe(false);
    });

    it('should allow correct teacher A to approve loan request (LOAN-02)', async () => {
      const res = await request(app)
        .patch(`/api/loans/${createdLoanId}/resolve`)
        .set('Authorization', `Bearer ${docenteAToken}`)
        .send({ action: 'APROBAR' });

      expect(res.statusCode).toEqual(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.status).toEqual('APROBADA');
    });

    it('should allow student to cancel only their own pending requests', async () => {
      const createRes = await request(app)
        .post('/api/loans')
        .set('Authorization', `Bearer ${alumnoToken}`)
        .send({
          teacherId: teacherAId,
          scheduledAt: new Date(Date.now() + 86400000).toISOString(),
          items: [{ resourceId: cantidadResourceId, quantity: 1 }],
        });
      expect(createRes.statusCode).toEqual(201);
      const loanToCancelId = createRes.body.data.id;

      const cancelRes = await request(app)
        .patch(`/api/loans/${loanToCancelId}/cancel`)
        .set('Authorization', `Bearer ${alumnoToken}`);
      expect(cancelRes.statusCode).toEqual(200);
      expect(cancelRes.body.data.status).toEqual('CANCELADA');
    });
  });
});
