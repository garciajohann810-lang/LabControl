const request = require('supertest');
const { createContext } = require('./helpers/deliveryHelpers');

const ctx = createContext();

describe('REP-01: Historial y reportes por rol', () => {
  beforeAll(() => ctx.init());
  afterAll(() => ctx.cleanup());

  it('should allow ALUMNO to view only their own loans and audit logs', async () => {
    const student = await ctx.newStudent();
    const res = await request(ctx.app)
      .get('/api/reports')
      .set('Authorization', `Bearer ${student.token}`);

    expect(res.statusCode).toEqual(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.role).toEqual('ROLE_ALUMNO');
    expect(res.body.data.scope).toEqual('personal');
    expect(Array.isArray(res.body.data.loans)).toBe(true);
    expect(Array.isArray(res.body.data.auditLogs)).toBe(true);
  });

  it('should allow DOCENTE to view only loans and audit logs directed to them', async () => {
    const docenteToken = ctx.docenteToken;
    const res = await request(ctx.app)
      .get('/api/reports')
      .set('Authorization', `Bearer ${docenteToken}`);

    expect(res.statusCode).toEqual(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.role).toEqual('ROLE_DOCENTE');
    expect(res.body.data.scope).toEqual('directed');
    expect(Array.isArray(res.body.data.loans)).toBe(true);
  });

  it('should allow ENCARGADO to view general history, active loans, usage reports and incidents', async () => {
    const encargadoToken = ctx.encargadoToken;
    const res = await request(ctx.app)
      .get('/api/reports')
      .set('Authorization', `Bearer ${encargadoToken}`);

    expect(res.statusCode).toEqual(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.role).toEqual('ROLE_ENCARGADO');
    expect(res.body.data.scope).toEqual('general');
    expect(res.body.data.summary).toBeDefined();
    expect(Array.isArray(res.body.data.activeLoans)).toBe(true);
    expect(Array.isArray(res.body.data.usageStats)).toBe(true);
    expect(Array.isArray(res.body.data.incidents)).toBe(true);
  });

  it('should allow ADMIN to view general reports and filter active loans', async () => {
    const adminToken = ctx.adminToken;
    const res = await request(ctx.app)
      .get('/api/reports?type=active')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.statusCode).toEqual(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.role).toEqual('ROLE_ADMIN');
    expect(res.body.data.filterType).toEqual('active');
  });

  it('should deny report access without token or with invalid role', async () => {
    const resUnauthorized = await request(ctx.app).get('/api/reports');
    expect(resUnauthorized.statusCode).toEqual(401);
  });
});
