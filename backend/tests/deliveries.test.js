const request = require('supertest');
const { createContext } = require('./helpers/deliveryHelpers');

const ctx = createContext();
const { prisma } = ctx;

describe('DELIV-01: Entrega atómica (RN-02, RN-04)', () => {
  beforeAll(() => ctx.init());
  afterAll(() => ctx.cleanup());

  it('should deliver an approved loan: ENTREGADA, serial unit PRESTADO, stock decremented, audit logged', async () => {
    const serie = await ctx.createSerieResource(1);
    const cantidad = await ctx.createCantidadResource(5);
    const student = await ctx.newStudent();
    const loan = await ctx.createApprovedLoan(student, [
      { resourceId: cantidad.id, quantity: 2 },
      { resourceId: serie.id, quantity: 1 },
    ]);
    const itemCant = loan.loanItems.find((i) => i.resourceId === cantidad.id);
    const itemSerie = loan.loanItems.find((i) => i.resourceId === serie.id);

    const res = await ctx.deliver(loan.id, [
      { loanItemId: itemCant.id },
      { loanItemId: itemSerie.id, serialUnitId: serie.serialUnits[0].id },
    ]);

    expect(res.statusCode).toEqual(200);
    expect(res.body.data.status).toEqual('ENTREGADA');
    expect(res.body.data.deliveredAt).toBeTruthy();

    const unit = await prisma.serialUnit.findUnique({ where: { id: serie.serialUnits[0].id } });
    expect(unit.status).toEqual('PRESTADO');
    const resCant = await prisma.resource.findUnique({ where: { id: cantidad.id } });
    expect(resCant.stockAvailable).toEqual(3);

    const logs = await ctx.audit(loan.id, 'DELIVER_LOAN');
    expect(logs).toHaveLength(1);
    expect(logs[0].previousState).toEqual('APROBADA');
    expect(logs[0].newState).toEqual('ENTREGADA');
  });

  it('should mark loan VENCIDA outside the transaction when more than 60 minutes late (RN-04)', async () => {
    const cantidad = await ctx.createCantidadResource(5);
    const student = await ctx.newStudent();
    const loan = await ctx.createApprovedLoan(student, [{ resourceId: cantidad.id, quantity: 1 }]);
    await ctx.setScheduledMinutesAgo(loan.id, 120);

    const res = await ctx.deliver(loan.id, [{ loanItemId: loan.loanItems[0].id }]);
    expect(res.statusCode).toEqual(500);
    expect(res.body.error.message).toMatch(/vencido/i);

    const after = await prisma.loan.findUnique({ where: { id: loan.id } });
    expect(after.status).toEqual('VENCIDA'); // persistida: el error no la revirtió
    expect(after.deliveredAt).toBeNull();
    const resCant = await prisma.resource.findUnique({ where: { id: cantidad.id } });
    expect(resCant.stockAvailable).toEqual(5);
    expect(await ctx.audit(loan.id, 'MARK_LOAN_VENCIDA')).toHaveLength(1);

    // Una solicitud VENCIDA ya no se puede entregar (RN-02)
    const retry = await ctx.deliver(loan.id, [{ loanItemId: loan.loanItems[0].id }]);
    expect(retry.statusCode).toEqual(500);
    expect(retry.body.error.message).toMatch(/RN-02/);
  });

  it('should still deliver when scheduledAt is less than 60 minutes late', async () => {
    const cantidad = await ctx.createCantidadResource(5);
    const student = await ctx.newStudent();
    const loan = await ctx.createApprovedLoan(student, [{ resourceId: cantidad.id, quantity: 1 }]);
    await ctx.setScheduledMinutesAgo(loan.id, 30);

    const res = await ctx.deliver(loan.id, [{ loanItemId: loan.loanItems[0].id }]);
    expect(res.statusCode).toEqual(200);
    expect(res.body.data.status).toEqual('ENTREGADA');
  });

  it('should reject delivery of a loan that is not APROBADA (RN-02)', async () => {
    const cantidad = await ctx.createCantidadResource(5);
    const student = await ctx.newStudent();
    const loan = await ctx.createPendingLoan(student, [{ resourceId: cantidad.id, quantity: 1 }]);

    const res = await ctx.deliver(loan.id, [{ loanItemId: loan.loanItems[0].id }]);
    expect(res.statusCode).toEqual(500);
    expect(res.body.error.message).toMatch(/APROBADA/);
  });

  it('should roll back everything if any part fails (simulated failure on a serial unit)', async () => {
    const serie = await ctx.createSerieResource(1);
    const cantidad = await ctx.createCantidadResource(5);
    const student = await ctx.newStudent();
    const loan = await ctx.createApprovedLoan(student, [
      { resourceId: cantidad.id, quantity: 2 },
      { resourceId: serie.id, quantity: 1 },
    ]);
    const itemCant = loan.loanItems.find((i) => i.resourceId === cantidad.id);
    const itemSerie = loan.loanItems.find((i) => i.resourceId === serie.id);

    // El ítem por cantidad se procesa primero; el de serie falla (unidad inexistente) -> rollback total
    const res = await ctx.deliver(loan.id, [
      { loanItemId: itemCant.id },
      { loanItemId: itemSerie.id, serialUnitId: 999999999 },
    ]);
    expect(res.statusCode).toEqual(500);

    const after = await prisma.loan.findUnique({ where: { id: loan.id } });
    expect(after.status).toEqual('APROBADA');
    expect(after.deliveredAt).toBeNull();
    expect((await prisma.resource.findUnique({ where: { id: cantidad.id } })).stockAvailable).toEqual(5);
    const unit = await prisma.serialUnit.findUnique({ where: { id: serie.serialUnits[0].id } });
    expect(unit.status).toEqual('DISPONIBLE');
    expect(await ctx.audit(loan.id, 'DELIVER_LOAN')).toHaveLength(0);
  });

  it('should reject delivery when stock is insufficient at delivery time and change nothing', async () => {
    const cantidad = await ctx.createCantidadResource(3);
    const loanA = await ctx.createApprovedLoan(await ctx.newStudent(), [{ resourceId: cantidad.id, quantity: 2 }]);
    const loanB = await ctx.createApprovedLoan(await ctx.newStudent(), [{ resourceId: cantidad.id, quantity: 2 }]);

    const resA = await ctx.deliver(loanA.id, [{ loanItemId: loanA.loanItems[0].id }]);
    expect(resA.statusCode).toEqual(200);

    const resB = await ctx.deliver(loanB.id, [{ loanItemId: loanB.loanItems[0].id }]);
    expect(resB.statusCode).toEqual(500);
    expect(resB.body.error.message).toMatch(/Stock disponible insuficiente/);

    expect((await prisma.loan.findUnique({ where: { id: loanB.id } })).status).toEqual('APROBADA');
    expect((await prisma.resource.findUnique({ where: { id: cantidad.id } })).stockAvailable).toEqual(1);
  });

  it('should reject a serial unit from another resource or not DISPONIBLE', async () => {
    const serie = await ctx.createSerieResource(1);
    const otra = await ctx.createSerieResource(1);
    const loan = await ctx.createApprovedLoan(await ctx.newStudent(), [{ resourceId: serie.id, quantity: 1 }]);
    const itemId = loan.loanItems[0].id;

    const wrong = await ctx.deliver(loan.id, [{ loanItemId: itemId, serialUnitId: otra.serialUnits[0].id }]);
    expect(wrong.statusCode).toEqual(500);

    await prisma.serialUnit.update({ where: { id: serie.serialUnits[0].id }, data: { status: 'DANADO' } });
    const notAvailable = await ctx.deliver(loan.id, [{ loanItemId: itemId, serialUnitId: serie.serialUnits[0].id }]);
    expect(notAvailable.statusCode).toEqual(500);
    expect(notAvailable.body.error.message).toMatch(/DISPONIBLE/);
    expect((await prisma.loan.findUnique({ where: { id: loan.id } })).status).toEqual('APROBADA');
  });

  it('should require serialUnitId for SERIE items and cover every loan item', async () => {
    const serie = await ctx.createSerieResource(1);
    const cantidad = await ctx.createCantidadResource(5);
    const loan = await ctx.createApprovedLoan(await ctx.newStudent(), [
      { resourceId: cantidad.id, quantity: 1 },
      { resourceId: serie.id, quantity: 1 },
    ]);
    const itemCant = loan.loanItems.find((i) => i.resourceId === cantidad.id);
    const itemSerie = loan.loanItems.find((i) => i.resourceId === serie.id);

    const missingItem = await ctx.deliver(loan.id, [{ loanItemId: itemCant.id }]);
    expect(missingItem.statusCode).toEqual(500);
    expect(missingItem.body.error.message).toMatch(/todos los ítems/);

    const missingSerial = await ctx.deliver(loan.id, [{ loanItemId: itemCant.id }, { loanItemId: itemSerie.id }]);
    expect(missingSerial.statusCode).toEqual(500);
    expect(missingSerial.body.error.message).toMatch(/serialUnitId/);
    expect((await prisma.resource.findUnique({ where: { id: cantidad.id } })).stockAvailable).toEqual(5);
  });

  it('should use a conditional update so concurrent deliveries only succeed once', async () => {
    const cantidad = await ctx.createCantidadResource(5);
    const loan = await ctx.createApprovedLoan(await ctx.newStudent(), [{ resourceId: cantidad.id, quantity: 2 }]);
    const payload = [{ loanItemId: loan.loanItems[0].id }];

    const results = await Promise.all([ctx.deliver(loan.id, payload), ctx.deliver(loan.id, payload)]);
    expect(results.map((r) => r.statusCode).sort()).toEqual([200, 500]);
    expect((await prisma.resource.findUnique({ where: { id: cantidad.id } })).stockAvailable).toEqual(3);
    expect(await ctx.audit(loan.id, 'DELIVER_LOAN')).toHaveLength(1);
  });

  it('should deny deliveries to non ENCARGADO/ADMIN roles', async () => {
    const cantidad = await ctx.createCantidadResource(5);
    const student = await ctx.newStudent();
    const loan = await ctx.createApprovedLoan(student, [{ resourceId: cantidad.id, quantity: 1 }]);
    const payload = [{ loanItemId: loan.loanItems[0].id }];

    expect((await ctx.deliver(loan.id, payload, student.token)).statusCode).toEqual(403);
    expect((await ctx.deliver(loan.id, payload, ctx.docenteToken)).statusCode).toEqual(403);
    const anon = await request(ctx.app).post(`/api/loans/${loan.id}/deliver`).send({ items: payload });
    expect(anon.statusCode).toEqual(401);
  });
});
