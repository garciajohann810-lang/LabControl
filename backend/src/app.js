const express = require('express');
const cors = require('cors');
const prisma = require('./config/prisma');
const errorHandler = require('./middleware/error.middleware');

const authRoutes = require('./modules/auth/auth.routes');
const userRoutes = require('./modules/users/user.routes');
const inventoryRoutes = require('./modules/inventory/inventory.routes');
const loanRoutes = require('./modules/loans/loan.routes');
const incidentRoutes = require('./modules/incidents/incident.routes');
const reportRoutes = require('./modules/reports/report.routes');

const app = express();

app.use(cors());
app.use(express.json());

// Rutas de API
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/loans', loanRoutes);
app.use('/api/incidents', incidentRoutes);
app.use('/api/reports', reportRoutes);

// Ruta de health check con SELECT 1 a la base de datos
app.get('/api/health', async (req, res, next) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.status(200).json({
      success: true,
      status: 'OK',
      message: 'LabControl API funcionando correctamente',
      database: 'Conectado',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    next(error);
  }
});

// Manejador global de errores
app.use(errorHandler);

module.exports = app;
