const express = require('express');
const cors = require('cors');
const prisma = require('./config/prisma');
const errorHandler = require('./middleware/error.middleware');

const app = express();

app.use(cors());
app.use(express.json());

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
