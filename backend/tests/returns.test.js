const request = require('supertest');
const { createContext } = require('./helpers/deliveryHelpers');

const ctx = createContext();
const { prisma } = ctx;

describe('DELIV-02: Devoluciones e incidencias', () => {
  beforeAll(() => ctx.init());
  afterAll(() => ctx.cleanup());

  const deliverCantidad = async (qty, stock = 10) => {
    const cantidad = await ctx.createCantidadResource(stock);
    const loan = await ctx.createApprovedLoan(await ctx.newStudent(), [{ resourceId: cantidad.id, quantity: qty }]);
    const itemId = loan.loanItems[0].id;
    const res = await ctx.deliver(loan.id, [{ loanItemId: itemId }]);
    expect(res.statusCode).toEqual(200);
    return { cantidad, loan, itemId };
  };

  const deliverSerie = async () => {
    const serie = await ctx.createSerieResource(1);
    const loan = await ctx.createApprovedLoan(await ctx.newStudent(), [{ resourceId: serie.id, quantity: 1 }]);
    const itemId = loan.loanItems[0].id;
    const unitId = serie.serialUnits[0].id;
    const res = await ctx.deliver(loan.id, [{ loanItemId: itemId, serialUnitId: unitId }]);
    expect(res.statusCode).toEqual(200);
    return { serie, loan, itemId, unitId };
  };

  it('SERIE without damage: unit back to DISPONIBLE, loan DEVUELTA, no incident, audit logged', async () => {
    const { loan, itemId, unitId } = await deliverSerie();

    const res = await ctx.giveBack(loan.id, [{ loanItemId: itemId }]);
    expect(res.statusCode).toEqual(200);
    expect(res.body.data.status).toEqual('DEVUELTA');
    expect(res.body.data.returnedAt).toBeTruthy();

    expect((await prisma.serialUnit.findUnique({ where: { id: unitId } })).status).toEqual('DISPONIBLE');
    expect(await prisma.incident.count({ where: { loanId: loan.id } })).toEqual(0);

    const logs = await ctx.audit(loan.id, 'RETURN_LOAN');
    expect(logs).toHaveLength(1);
    expect(logs[0].previousState).toEqual('ENTREGADA');
    expect(logs[0].newState).toEqual('DEVUELTA');
  });

  it('SERIE with damage: unit DANADO, incident registered with its audit trail', async () => {
    const { serie, loan, itemId, unitId } = await deliverSerie();

    const res = await ctx.giveBack(loan.id, [
      { loanItemId: itemId, damaged: true, incidentDescription: 'Pantalla rota' },
    ]);
    expect(res.statusCode).toEqual(200);
    expect(res.body.data.status).toEqual('DEVUELTA');

    expect((await prisma.serialUnit.findUnique({ where: { id: unitId } })).status).toEqual('DANADO');

    const incidents = await prisma.incident.findMany({ where: { loanId: loan.id } });
    expect(incidents).toHaveLength(1);
    expect(incidents[0].serialUnitId).toEqual(unitId);
    expect(incidents[0].resourceId).toEqual(serie.id);
    expect(incidents[0].description).toEqual('Pantalla rota');
    expect(incidents[0].quantity).toEqual(1);
    expect(await ctx.audit(loan.id, 'CREATE_INCIDENT')).toHaveLength(1);
  });

  it('CANTIDAD without damage: full stock is restored', async () => {
    const { cantidad, loan, itemId } = await deliverCantidad(3);
    expect((await prisma.resource.findUnique({ where: { id: cantidad.id } })).stockAvailable).toEqual(7);

    const res = await ctx.giveBack(loan.id, [{ loanItemId: itemId }]);
    expect(res.statusCode).toEqual(200);

    const after = await prisma.resource.findUnique({ where: { id: cantidad.id } });
    expect(after.stockAvailable).toEqual(10);
    expect(after.stockDamaged).toEqual(0);
    expect(await prisma.incident.count({ where: { loanId: loan.id } })).toEqual(0);
  });

  it('CANTIDAD with damagedQuantity per item: partial restore, stockDamaged incremented, incident quantity', async () => {
    const { cantidad, loan, itemId } = await deliverCantidad(4);

    const res = await ctx.giveBack(loan.id, [
      { loanItemId: itemId, damagedQuantity: 1, incidentDescription: 'Un cable cortado' },
    ]);
    expect(res.statusCode).toEqual(200);

    const after = await prisma.resource.findUnique({ where: { id: cantidad.id } });
    expect(after.stockAvailable).toEqual(9); // 10 - 4 + 3 en buen estado
    expect(after.stockDamaged).toEqual(1);

    const incidents = await prisma.incident.findMany({ where: { loanId: loan.id } });
    expect(incidents).toHaveLength(1);
    expect(incidents[0].quantity).toEqual(1);
    expect(incidents[0].serialUnitId).toBeNull();
    expect(await ctx.audit(loan.id, 'CREATE_INCIDENT')).toHaveLength(1);
  });

  it('CANTIDAD with all units damaged: nothing returns to available stock', async () => {
    const { cantidad, loan, itemId } = await deliverCantidad(2);

    const res = await ctx.giveBack(loan.id, [{ loanItemId: itemId, damagedQuantity: 2 }]);
    expect(res.statusCode).toEqual(200);

    const after = await prisma.resource.findUnique({ where: { id: cantidad.id } });
    expect(after.stockAvailable).toEqual(8);
    expect(after.stockDamaged).toEqual(2);
  });

  it('should reject an invalid damagedQuantity and roll back (loan stays ENTREGADA)', async () => {
    const { cantidad, loan, itemId } = await deliverCantidad(2);

    const res = await ctx.giveBack(loan.id, [{ loanItemId: itemId, damagedQuantity: 5 }]);
    expect(res.statusCode).toEqual(500);
    expect(res.body.error.message).toMatch(/Cantidad dañada inválida/);

    const after = await prisma.loan.findUnique({ where: { id: loan.id } });
    expect(after.status).toEqual('ENTREGADA');
    expect(after.returnedAt).toBeNull();
    expect((await prisma.resource.findUnique({ where: { id: cantidad.id } })).stockAvailable).toEqual(8);
    expect(await ctx.audit(loan.id, 'RETURN_LOAN')).toHaveLength(0);
  });

  it('should roll back the whole return if an incident cannot be completed (second item invalid)', async () => {
    const serie = await ctx.createSerieResource(1);
    const cantidad = await ctx.createCantidadResource(10);
    const loan = await ctx.createApprovedLoan(await ctx.newStudent(), [
      { resourceId: serie.id, quantity: 1 },
      { resourceId: cantidad.id, quantity: 2 },
    ]);
    const itemSerie = loan.loanItems.find((i) => i.resourceId === serie.id);
    const itemCant = loan.loanItems.find((i) => i.resourceId === cantidad.id);
    const unitId = serie.serialUnits[0].id;
    await ctx.deliver(loan.id, [
      { loanItemId: itemSerie.id, serialUnitId: unitId },
      { loanItemId: itemCant.id },
    ]);

    // La serie se procesa con daño y luego el ítem por cantidad falla -> nada debe quedar guardado
    const res = await ctx.giveBack(loan.id, [
      { loanItemId: itemSerie.id, damaged: true },
      { loanItemId: itemCant.id, damagedQuantity: 9 },
    ]);
    expect(res.statusCode).toEqual(500);

    expect((await prisma.loan.findUnique({ where: { id: loan.id } })).status).toEqual('ENTREGADA');
    expect((await prisma.serialUnit.findUnique({ where: { id: unitId } })).status).toEqual('PRESTADO');
    expect(await prisma.incident.count({ where: { loanId: loan.id } })).toEqual(0);
    expect(await ctx.audit(loan.id, 'CREATE_INCIDENT')).toHaveLength(0);
  });

  it('should only return ENTREGADA loans (not APROBADA, VENCIDA or already DEVUELTA)', async () => {
    const cantidad = await ctx.createCantidadResource(10);

    // APROBADA (nunca entregada)
    const approved = await ctx.createApprovedLoan(await ctx.newStudent(), [{ resourceId: cantidad.id, quantity: 1 }]);
    const itemId = approved.loanItems[0].id;
    const r1 = await ctx.giveBack(approved.id, [{ loanItemId: itemId }]);
    expect(r1.statusCode).toEqual(500);
    expect(r1.body.error.message).toMatch(/ENTREGADA/);

    // VENCIDA (nunca se entregó)
    await ctx.setScheduledMinutesAgo(approved.id, 120);
    await ctx.deliver(approved.id, [{ loanItemId: itemId }]);
    expect((await prisma.loan.findUnique({ where: { id: approved.id } })).status).toEqual('VENCIDA');
    const r2 = await ctx.giveBack(approved.id, [{ loanItemId: itemId }]);
    expect(r2.statusCode).toEqual(500);
    expect(r2.body.error.message).toMatch(/VENCIDA/);
    expect((await prisma.resource.findUnique({ where: { id: cantidad.id } })).stockAvailable).toEqual(10);

    // Ya DEVUELTA: no se reintegra stock dos veces
    const d = await deliverCantidad(1);
    expect((await ctx.giveBack(d.loan.id, [{ loanItemId: d.itemId }])).statusCode).toEqual(200);
    const again = await ctx.giveBack(d.loan.id, [{ loanItemId: d.itemId }]);
    expect(again.statusCode).toEqual(500);
    expect((await prisma.resource.findUnique({ where: { id: d.cantidad.id } })).stockAvailable).toEqual(10);
  });

  it('should not duplicate stock when returns are requested concurrently', async () => {
    const { cantidad, loan, itemId } = await deliverCantidad(3);

    const results = await Promise.all([
      ctx.giveBack(loan.id, [{ loanItemId: itemId }]),
      ctx.giveBack(loan.id, [{ loanItemId: itemId }]),
    ]);
    expect(results.map((r) => r.statusCode).sort()).toEqual([200, 500]);
    expect((await prisma.resource.findUnique({ where: { id: cantidad.id } })).stockAvailable).toEqual(10);
    expect(await ctx.audit(loan.id, 'RETURN_LOAN')).toHaveLength(1);
  });

  it('should deny returns to non ENCARGADO/ADMIN roles', async () => {
    const { loan, itemId } = await deliverCantidad(1);
    const student = await ctx.newStudent();
    expect((await ctx.giveBack(loan.id, [{ loanItemId: itemId }], student.token)).statusCode).toEqual(403);
    expect((await ctx.giveBack(loan.id, [{ loanItemId: itemId }], ctx.docenteToken)).statusCode).toEqual(403);
  });

  it('should expose incidents to ENCARGADO/ADMIN only (GET /api/incidents)', async () => {
    const { loan, itemId } = await deliverCantidad(2);
    await ctx.giveBack(loan.id, [{ loanItemId: itemId, damagedQuantity: 1, incidentDescription: 'Dañado en uso' }]);

    const list = await request(ctx.app)
      .get(`/api/incidents?loanId=${loan.id}`)
      .set('Authorization', `Bearer ${ctx.encargadoToken}`);
    expect(list.statusCode).toEqual(200);
    expect(list.body.data).toHaveLength(1);
    expect(list.body.data[0].description).toEqual('Dañado en uso');

    const one = await request(ctx.app)
      .get(`/api/incidents/${list.body.data[0].id}`)
      .set('Authorization', `Bearer ${ctx.adminToken}`);
    expect(one.statusCode).toEqual(200);

    const missing = await request(ctx.app)
      .get('/api/incidents/999999999')
      .set('Authorization', `Bearer ${ctx.adminToken}`);
    expect(missing.statusCode).toEqual(404);

    const student = await ctx.newStudent();
    const denied = await request(ctx.app).get('/api/incidents').set('Authorization', `Bearer ${student.token}`);
    expect(denied.statusCode).toEqual(403);
  });
});

