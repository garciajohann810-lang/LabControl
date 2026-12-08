const request = require('supertest');
const app = require('../src/app');
const prisma = require('../src/config/prisma');

describe('Auth & User Module Integration Tests (AUTH-01, AUTH-02, USER-01, USER-02)', () => {
  let adminToken;
  let encargadoToken;
  let docenteToken;
  let alumnoToken;

  beforeAll(async () => {
    const adminRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@labcontrol.com', password: 'LabControl2026*' });
    adminToken = adminRes.body.token;

    const encargadoRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'encargado@labcontrol.com', password: 'LabControl2026*' });
    encargadoToken = encargadoRes.body.token;

    const docenteRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'juan.perez@labcontrol.com', password: 'LabControl2026*' });
    docenteToken = docenteRes.body.token;

    const alumnoRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'carlos.gomez@labcontrol.com', password: 'LabControl2026*' });
    alumnoToken = alumnoRes.body.token;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  describe('AUTH-01 & AUTH-02: Registro y Login', () => {
    it('should register a new user successfully (always ROLE_ALUMNO, ignoring any role sent)', async () => {
      const email = `test.alumno.${Date.now()}@labcontrol.com`;
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Nuevo Alumno Prueba',
          email,
          password: 'Password123*',
          role: 'ROLE_ADMIN',
        });

      expect(res.statusCode).toEqual(201);
      expect(res.body.success).toBe(true);
      expect(res.body.token).toBeDefined();
      expect(res.body.user.role).toEqual('ROLE_ALUMNO');
      expect(res.body.user.passwordHash).toBeUndefined();
    });

    it('should login correctly with correct credentials', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'admin@labcontrol.com', password: 'LabControl2026*' });

      expect(res.statusCode).toEqual(200);
      expect(res.body.success).toBe(true);
      expect(res.body.token).toBeDefined();
      expect(res.body.user.email).toEqual('admin@labcontrol.com');
      expect(res.body.user.passwordHash).toBeUndefined();
    });

    it('should return identical error message for incorrect email or incorrect password', async () => {
      const resWrongEmail = await request(app)
        .post('/api/auth/login')
        .send({ email: 'noexistente@labcontrol.com', password: 'LabControl2026*' });

      const resWrongPassword = await request(app)
        .post('/api/auth/login')
        .send({ email: 'admin@labcontrol.com', password: 'WrongPassword' });

      expect(resWrongEmail.statusCode).toEqual(401);
      expect(resWrongPassword.statusCode).toEqual(401);
      expect(resWrongEmail.body.message).toEqual(resWrongPassword.body.message);
      expect(resWrongEmail.body.message).toEqual('Correo o contraseña incorrectos');
    });

    it('should reject login for inactive users (active = false)', async () => {
      const email = `inactive.${Date.now()}@labcontrol.com`;
      const reg = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Inactivo', email, password: 'Password123*' });
      const userId = reg.body.user.id;

      await request(app)
        .put(`/api/users/${userId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ active: false });

      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({ email, password: 'Password123*' });

      expect(loginRes.statusCode).toEqual(401);
      expect(loginRes.body.message).toEqual('Correo o contraseña incorrectos');
    });
  });

  describe('USER-01 & Security: Permisos y Gestión de Usuarios', () => {
    it('should return 401 without token', async () => {
      const res = await request(app).get('/api/users');
      expect(res.statusCode).toEqual(401);
      expect(res.body.success).toBe(false);
    });

    it('should return 403 with incorrect role (non-admin trying to access admin users endpoint)', async () => {
      const res = await request(app)
        .get('/api/users')
        .set('Authorization', `Bearer ${alumnoToken}`);

      expect(res.statusCode).toEqual(403);
      expect(res.body.success).toBe(false);
    });

    it('should allow ROLE_ADMIN to list all users without password hashes', async () => {
      const res = await request(app)
        .get('/api/users')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.statusCode).toEqual(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      res.body.data.forEach((u) => {
        expect(u.passwordHash).toBeUndefined();
      });
    });

    it('should allow ROLE_ADMIN to create, update, and perform soft delete', async () => {
      const email = `new.user.${Date.now()}@labcontrol.com`;
      const createRes = await request(app)
        .post('/api/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Docente Creado por Admin',
          email,
          password: 'Password123*',
          role: 'ROLE_DOCENTE',
        });

      expect(createRes.statusCode).toEqual(201);
      expect(createRes.body.data.role).toEqual('ROLE_DOCENTE');
      expect(createRes.body.data.passwordHash).toBeUndefined();
      const newUserId = createRes.body.data.id;

      const updateRes = await request(app)
        .put(`/api/users/${newUserId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Docente Actualizado' });

      expect(updateRes.statusCode).toEqual(200);
      expect(updateRes.body.data.name).toEqual('Docente Actualizado');

      const deleteRes = await request(app)
        .put(`/api/users/${newUserId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ active: false });

      expect(deleteRes.statusCode).toEqual(200);
      expect(deleteRes.body.data.active).toBe(false);
    });

    it('should prevent admin from deactivating or removing admin role from themselves', async () => {
      const listRes = await request(app)
        .get('/api/users')
        .set('Authorization', `Bearer ${adminToken}`);
      const adminUser = listRes.body.data.find((u) => u.email === 'admin@labcontrol.com');

      const selfDeactivateRes = await request(app)
        .put(`/api/users/${adminUser.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ active: false });

      expect(selfDeactivateRes.statusCode).toEqual(400);

      const selfRoleChangeRes = await request(app)
        .put(`/api/users/${adminUser.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ role: 'ROLE_ALUMNO' });

      expect(selfRoleChangeRes.statusCode).toEqual(400);
    });

    it('should test cross-role permissions across the 4 roles for protected routes', async () => {
      const roles = [
        { name: 'admin', token: adminToken },
        { name: 'encargado', token: encargadoToken },
        { name: 'docente', token: docenteToken },
        { name: 'alumno', token: alumnoToken },
      ];

      for (const r of roles) {
        const res = await request(app)
          .get('/api/users')
          .set('Authorization', `Bearer ${r.token}`);

        if (r.name === 'admin') {
          expect(res.statusCode).toEqual(200);
        } else {
          expect(res.statusCode).toEqual(403);
        }
      }
    });
  });

  describe('USER-02: Teachers endpoint', () => {
    it('should allow any authenticated user to get active teachers without email or password', async () => {
      const tokens = [adminToken, encargadoToken, docenteToken, alumnoToken];

      for (const token of tokens) {
        const res = await request(app)
          .get('/api/users/teachers')
          .set('Authorization', `Bearer ${token}`);

        expect(res.statusCode).toEqual(200);
        expect(res.body.success).toBe(true);
        expect(Array.isArray(res.body.data)).toBe(true);
        res.body.data.forEach((t) => {
          expect(t.id).toBeDefined();
          expect(t.name).toBeDefined();
          expect(t.email).toBeUndefined();
          expect(t.passwordHash).toBeUndefined();
        });
      }
    });

    it('should return 401 on teachers endpoint without token', async () => {
      const res = await request(app).get('/api/users/teachers');
      expect(res.statusCode).toEqual(401);
    });
  });
});
