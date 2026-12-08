const request = require('supertest');
const app = require('../src/app');
const prisma = require('../src/config/prisma');

describe('GET /api/health', () => {
  it('should return 200 OK and database connected status using test db', async () => {
    const res = await request(app).get('/api/health');
    expect(res.statusCode).toEqual(200);
    expect(res.body.success).toBe(true);
    expect(res.body.status).toBe('OK');
    expect(res.body.database).toBe('Conectado');
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });
});
