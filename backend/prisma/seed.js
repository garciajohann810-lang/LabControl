const { PrismaClient, Role, ResourceType, UnitStatus } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('Iniciando sembrado de datos (seed) de LabControl...');

  // Hash para contraseña genérica de desarrollo local
  const defaultPasswordHash = await bcrypt.hash('LabControl2026*', 10);

  // 1. Usuarios (1 Admin, 1 Encargado, 2 Docentes, 2 Alumnos)
  const usersData = [
    {
      name: 'Administrador General',
      email: 'admin@labcontrol.com',
      passwordHash: defaultPasswordHash,
      role: Role.ROLE_ADMIN,
      active: true,
    },
    {
      name: 'Encargado de Laboratorio',
      email: 'encargado@labcontrol.com',
      passwordHash: defaultPasswordHash,
      role: Role.ROLE_ENCARGADO,
      active: true,
    },
    {
      name: 'Docente Juan Pérez',
      email: 'juan.perez@labcontrol.com',
      passwordHash: defaultPasswordHash,
      role: Role.ROLE_DOCENTE,
      active: true,
    },
    {
      name: 'Docente María López',
      email: 'maria.lopez@labcontrol.com',
      passwordHash: defaultPasswordHash,
      role: Role.ROLE_DOCENTE,
      active: true,
    },
    {
      name: 'Alumno Carlos Gómez',
      email: 'carlos.gomez@labcontrol.com',
      passwordHash: defaultPasswordHash,
      role: Role.ROLE_ALUMNO,
      active: true,
    },
    {
      name: 'Alumno Ana Torres',
      email: 'ana.torres@labcontrol.com',
      passwordHash: defaultPasswordHash,
      role: Role.ROLE_ALUMNO,
      active: true,
    },
  ];

  for (const userData of usersData) {
    await prisma.user.upsert({
      where: { email: userData.email },
      update: {
        name: userData.name,
        passwordHash: userData.passwordHash,
        role: userData.role,
        active: userData.active,
      },
      create: userData,
    });
  }
  console.log('Usuarios sembrados correctamente.');

  // 2. Recursos de ejemplo
  // 2 con número de serie (3 laptops, 2 proyectores) y 2 por cantidad (20 cables HDMI, 5 multímetros)
  const resourcesData = [
    {
      name: 'Laptop Dell Latitude 3420',
      category: 'Cómputo',
      description: 'Laptop asignada para prácticas de desarrollo y redes',
      type: ResourceType.SERIE,
      active: true,
      stockTotal: 3,
      stockAvailable: 3,
      stockDamaged: 0,
      stockMaintenance: 0,
      serialUnits: {
        create: [
          { serialNumber: 'LAP-DELL-001', status: UnitStatus.DISPONIBLE },
          { serialNumber: 'LAP-DELL-002', status: UnitStatus.DISPONIBLE },
          { serialNumber: 'LAP-DELL-003', status: UnitStatus.DISPONIBLE },
        ],
      },
    },
    {
      name: 'Proyector Epson PowerLite',
      category: 'Audiovisual',
      description: 'Proyector multimedia HD para aulas y laboratorios',
      type: ResourceType.SERIE,
      active: true,
      stockTotal: 2,
      stockAvailable: 2,
      stockDamaged: 0,
      stockMaintenance: 0,
      serialUnits: {
        create: [
          { serialNumber: 'PRJ-EPSON-101', status: UnitStatus.DISPONIBLE },
          { serialNumber: 'PRJ-EPSON-102', status: UnitStatus.DISPONIBLE },
        ],
      },
    },
    {
      name: 'Cable HDMI 2m',
      category: 'Accesorios',
      description: 'Cable HDMI de alta velocidad con conectores reforzados',
      type: ResourceType.CANTIDAD,
      active: true,
      stockTotal: 20,
      stockAvailable: 20,
      stockDamaged: 0,
      stockMaintenance: 0,
    },
    {
      name: 'Multímetro Digital Fluke',
      category: 'Instrumentación',
      description: 'Multímetro digital de banco para mediciones eléctricas',
      type: ResourceType.CANTIDAD,
      active: true,
      stockTotal: 5,
      stockAvailable: 5,
      stockDamaged: 0,
      stockMaintenance: 0,
    },
  ];

  for (const resData of resourcesData) {
    const existingResource = await prisma.resource.findFirst({
      where: { name: resData.name },
    });

    if (existingResource) {
      await prisma.resource.update({
        where: { id: existingResource.id },
        data: {
          category: resData.category,
          description: resData.description,
          active: resData.active,
          stockTotal: resData.stockTotal,
          stockAvailable: resData.stockAvailable,
          stockDamaged: resData.stockDamaged,
          stockMaintenance: resData.stockMaintenance,
        },
      });
      // Sincronizar unidades seriadas si aplica
      if (resData.type === ResourceType.SERIE && resData.serialUnits) {
        for (const su of resData.serialUnits.create) {
          const existingUnit = await prisma.serialUnit.findUnique({
            where: { serialNumber: su.serialNumber },
          });
          if (!existingUnit) {
            await prisma.serialUnit.create({
              data: {
                resourceId: existingResource.id,
                serialNumber: su.serialNumber,
                status: su.status,
              },
            });
          }
        }
      }
    } else {
      await prisma.resource.create({
        data: resData,
      });
    }
  }

  console.log('Recursos y unidades seriadas sembrados correctamente.');
  console.log('Sembrado de datos finalizado con éxito.');
}

main()
  .catch((e) => {
    console.error('Error durante el sembrado de datos:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
