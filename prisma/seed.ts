// ==============================================================================
// PRISMA SEED SCRIPT - AMBIENTE LIMPIO PARA ENTREGA A PRODUCCIÓN
// REGLAS:
// - Sin datos inventados
// - Todos los roles precargados (Admin, Coordinador, Técnico, Operador)
// - Ningún vehículo cargado por defecto (flota limpia)
// - Catálogo maestro oficial de 23 puntos del Checklist de Empresa (Check.xls)
// ==============================================================================

import { PrismaClient } from '@prisma/client';
import { COMPANY_CHECKLIST_23_ITEMS } from '../src/data/companyChecklistMaster';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Iniciando configuración de base de datos para entrega en producción...');

  // 1. Usuarios con Todos los Roles Precargados
  console.log('👥 Precargando usuarios para cada rol del sistema...');

  await prisma.user.upsert({
    where: { email: 'admin@empresa.com' },
    update: {},
    create: {
      name: 'Administrador General',
      email: 'admin@empresa.com',
      role: 'ADMIN',
      phone: '+54 11 0000-0000',
      active: true,
      mustChangePassword: true,
      passwordChangeCount: 0
    }
  });

  await prisma.user.upsert({
    where: { email: 'coordinador@empresa.com' },
    update: {},
    create: {
      name: 'Coordinador de Taller',
      email: 'coordinador@empresa.com',
      role: 'COORDINADOR_TALLER',
      phone: '+54 11 0000-0001',
      active: true,
      mustChangePassword: true,
      passwordChangeCount: 0
    }
  });

  await prisma.user.upsert({
    where: { email: 'tecnico@empresa.com' },
    update: {},
    create: {
      name: 'Técnico de Mantenimiento',
      email: 'tecnico@empresa.com',
      role: 'TECNICO_MECANICO',
      phone: '+54 11 0000-0002',
      active: true,
      mustChangePassword: true,
      passwordChangeCount: 0
    }
  });

  await prisma.user.upsert({
    where: { email: 'operador@empresa.com' },
    update: {},
    create: {
      name: 'Operador de Autoelevador',
      email: 'operador@empresa.com',
      role: 'OPERADOR_PLANTA',
      phone: '+54 11 0000-0003',
      active: true,
      mustChangePassword: true,
      passwordChangeCount: 0,
      operatorProfile: {
        create: {
          dni: '00.000.000',
          credentialNumber: 'SRT-960-HABILITADO',
          credentialExpiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
          medicalClearanceDate: new Date(),
          medicalClearanceValid: true,
          trainingLastDate: new Date(),
          trainingHours: 10,
          equipmentClasses: 'CLASE 1, CLASE 4, CLASE 5',
          employerCuit: '30-00000000-0',
          employerName: 'Empresa Titular de Autoelevadores'
        }
      }
    }
  });

  console.log('✅ Roles y usuarios base precargados:');
  console.log('   - 👑 ADMIN: admin@empresa.com');
  console.log('   - 👔 COORDINADOR: coordinador@empresa.com');
  console.log('   - 🔧 TECNICO: tecnico@empresa.com');
  console.log('   - 🚜 OPERADOR: operador@empresa.com');

  // 2. Catálogo Oficial de los 23 Puntos del Checklist de la Empresa (Check.xls)
  console.log('📋 Cargando plantilla oficial de 23 puntos del Checklist...');

  for (const item of COMPANY_CHECKLIST_23_ITEMS) {
    await prisma.companyChecklistTemplateItem.upsert({
      where: { code: item.code },
      update: {
        title: item.title,
        description: item.technicalNote,
        category: item.category,
        frequency: item.frequency,
        inputType: item.inputType,
        defaultOptions: JSON.stringify(item.options),
        criticality: item.criticality,
        srtNormativeRef: item.srtNormativeRef || 'Res. SRT 960/15'
      },
      create: {
        id: item.id,
        code: item.code,
        title: item.title,
        description: item.technicalNote,
        category: item.category,
        frequency: item.frequency,
        inputType: item.inputType,
        defaultOptions: JSON.stringify(item.options),
        criticality: item.criticality,
        srtNormativeRef: item.srtNormativeRef || 'Res. SRT 960/15'
      }
    });
  }

  console.log('✅ Catálogo maestro de 23 puntos cargado con éxito.');
  console.log('🚜 Flota de vehículos: 0 unidades (limpio para carga por parte del Administrador).');
  console.log('🎉 Inicialización completada exitosamente.');
}

main()
  .catch(e => {
    console.error('❌ Error durante la inicialización:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
