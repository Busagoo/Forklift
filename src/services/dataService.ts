// ==============================================================================
// SERVICIO DE DATOS Y PERSISTENCIA MULTI-TENANT (SISTEMA SAAS MULTI-EMPRESA)
// Aísla completamente la flota, usuarios, checklists y OTs por Empresa (Tenant).
// ==============================================================================

import { Client, Machine, User, WorkOrder, Part, UserRole } from '../types/gmao';
import { Company } from '../types/company';
import { CompanyShiftChecklistSubmission } from '../types/companyChecklist';

const STORAGE_KEYS = {
  COMPANIES: 'gmao_prod_companies_v2',
  ACTIVE_COMPANY: 'gmao_prod_active_company_v2',
  MACHINES: 'gmao_prod_machines_v2',
  CLIENTS: 'gmao_prod_clients_v2',
  USERS: 'gmao_prod_users_v2',
  WORK_ORDERS: 'gmao_prod_work_orders_v2',
  PARTS: 'gmao_prod_parts_v2',
  CHECKLISTS: 'gmao_prod_checklists_v2',
  INITIALIZED: 'gmao_prod_initialized_v3_demo_fleet'
};

// ------------------------------------------------------------------------------
// EMPRESAS (TENANTS) PRECONFIGURADAS PARA DEMOSTRACIÓN Y PRODUCCIÓN
// ------------------------------------------------------------------------------
export const PRECONFIGURED_COMPANIES: Company[] = [
  {
    id: 'comp-quilmes',
    name: 'Cervecería y Maltería Quilmes S.A.',
    cuit: '30-50001234-9',
    slug: 'quilmes',
    address: 'Av. 12 de Octubre y Gran Canaria, Quilmes, Bs. As.',
    contactEmail: 'mantenimiento.flota@quilmes.com.ar',
    contactPhone: '+54 11 4365-7000',
    logoUrl: 'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?w=120&h=120&fit=crop',
    plan: 'ENTERPRISE',
    subscriptionStatus: 'ACTIVE',
    billingProvider: 'MERCADOPAGO',
    maxMachines: 999,
    maxUsers: 999,
    active: true,
    settings: {
      shiftPattern: 'THREE_SHIFTS',
      alertEmails: ['higiene@quilmes.com.ar', 'taller@quilmes.com.ar'],
      lotoAutoTrigger: true,
      allowOfflineSync: true,
      requireSupervisorSignature: true,
      dailyHoursLimitWarning: 18
    },
    createdAt: new Date('2026-01-15')
  },
  {
    id: 'comp-andreani',
    name: 'Logística Andreani S.A.',
    cuit: '30-65432109-8',
    slug: 'andreani',
    address: 'Central Inteligente Norlog, Benavídez, Bs. As.',
    contactEmail: 'operaciones.naves@andreani.com',
    contactPhone: '+54 11 4480-9000',
    logoUrl: 'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?w=120&h=120&fit=crop',
    plan: 'PROFESSIONAL',
    subscriptionStatus: 'ACTIVE',
    billingProvider: 'MERCADOPAGO',
    maxMachines: 25,
    maxUsers: 60,
    active: true,
    settings: {
      shiftPattern: 'THREE_SHIFTS',
      alertEmails: ['seguridad@andreani.com'],
      lotoAutoTrigger: true,
      allowOfflineSync: true,
      requireSupervisorSignature: false,
      dailyHoursLimitWarning: 16
    },
    createdAt: new Date('2026-02-10')
  },
  {
    id: 'comp-arcor',
    name: 'Grupo Arcor Planta Luján',
    cuit: '30-50274263-5',
    slug: 'arcor',
    address: 'Ruta Provincial 6 Km 162, Luján, Bs. As.',
    contactEmail: 'taller.autoelevadores@arcor.com',
    contactPhone: '+54 2323 42-1200',
    logoUrl: 'https://images.unsplash.com/photo-1565793298595-6a879b1d9492?w=120&h=120&fit=crop',
    plan: 'PROFESSIONAL',
    subscriptionStatus: 'ACTIVE',
    billingProvider: 'STRIPE',
    maxMachines: 25,
    maxUsers: 60,
    active: true,
    settings: {
      shiftPattern: 'THREE_SHIFTS',
      alertEmails: ['jefeturno@arcor.com'],
      lotoAutoTrigger: true,
      allowOfflineSync: true,
      requireSupervisorSignature: true,
      dailyHoursLimitWarning: 20
    },
    createdAt: new Date('2026-03-01')
  }
];

// ------------------------------------------------------------------------------
// USUARIOS MULTI-EMPRESA
// ------------------------------------------------------------------------------
export const PRECONFIGURED_ROLE_USERS: User[] = [
  // SuperAdmin global de la plataforma
  {
    id: 'usr-superadmin',
    name: 'Administrador Plataforma',
    email: 'superadmin@autoelevadores.com',
    role: 'SUPERADMIN',
    phone: '+54 11 9999-0000',
    active: true,
    authProvider: 'CREDENTIALS',
    initialPasswordAssignedByAdmin: 'Super2026!',
    mustChangePassword: false,
    passwordChangeCount: 1,
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&h=120&fit=crop',
    createdAt: new Date()
  },
  // Usuarios de Cervecería Quilmes
  {
    id: 'usr-admin-quilmes',
    companyId: 'comp-quilmes',
    name: 'Gerencia Mantenimiento Quilmes',
    email: 'admin@quilmes.com',
    role: 'ADMIN',
    phone: '+54 11 4000-0001',
    active: true,
    authProvider: 'CREDENTIALS',
    initialPasswordAssignedByAdmin: 'Admin2026!',
    mustChangePassword: true,
    passwordChangeCount: 0,
    avatarUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=120&h=120&fit=crop',
    createdAt: new Date()
  },
  {
    id: 'usr-coord-quilmes',
    companyId: 'comp-quilmes',
    name: 'Coordinador Turno Quilmes',
    email: 'coordinador@quilmes.com',
    role: 'COORDINADOR',
    phone: '+54 11 4000-0002',
    active: true,
    authProvider: 'CREDENTIALS',
    initialPasswordAssignedByAdmin: 'Coord2026!',
    mustChangePassword: true,
    passwordChangeCount: 0,
    avatarUrl: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=120&h=120&fit=crop',
    createdAt: new Date()
  },
  {
    id: 'usr-tech-quilmes',
    companyId: 'comp-quilmes',
    name: 'Técnico Mecánico Quilmes',
    email: 'tecnico@quilmes.com',
    role: 'TECNICO',
    phone: '+54 11 4000-0003',
    active: true,
    authProvider: 'CREDENTIALS',
    initialPasswordAssignedByAdmin: 'Tecnico2026!',
    mustChangePassword: true,
    passwordChangeCount: 0,
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&h=120&fit=crop',
    createdAt: new Date()
  },
  {
    id: 'usr-op-quilmes',
    companyId: 'comp-quilmes',
    name: 'Operador Noriega Diego',
    email: 'operador@quilmes.com',
    role: 'OPERADOR',
    phone: '+54 11 4000-0004',
    active: true,
    authProvider: 'CREDENTIALS',
    initialPasswordAssignedByAdmin: 'Operador2026!',
    mustChangePassword: true,
    passwordChangeCount: 0,
    avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=120&h=120&fit=crop',
    createdAt: new Date()
  },
  // Usuarios de Andreani
  {
    id: 'usr-admin-andreani',
    companyId: 'comp-andreani',
    name: 'Jefe Flota Andreani',
    email: 'admin@andreani.com',
    role: 'ADMIN',
    phone: '+54 11 4480-9001',
    active: true,
    authProvider: 'CREDENTIALS',
    initialPasswordAssignedByAdmin: 'Andreani2026!',
    mustChangePassword: true,
    passwordChangeCount: 0,
    avatarUrl: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=120&h=120&fit=crop',
    createdAt: new Date()
  },
  {
    id: 'usr-op-andreani',
    companyId: 'comp-andreani',
    name: 'Operador Zárate Lucas',
    email: 'operador@andreani.com',
    role: 'OPERADOR',
    phone: '+54 11 4480-9002',
    active: true,
    authProvider: 'CREDENTIALS',
    initialPasswordAssignedByAdmin: 'Operador2026!',
    mustChangePassword: true,
    passwordChangeCount: 0,
    avatarUrl: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=120&h=120&fit=crop',
    createdAt: new Date()
  },
  // Usuarios de Arcor
  {
    id: 'usr-admin-arcor',
    companyId: 'comp-arcor',
    name: 'Seguridad Operativa Arcor',
    email: 'admin@arcor.com',
    role: 'ADMIN',
    phone: '+54 2323 42-1201',
    active: true,
    authProvider: 'CREDENTIALS',
    initialPasswordAssignedByAdmin: 'Arcor2026!',
    mustChangePassword: true,
    passwordChangeCount: 0,
    avatarUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=120&h=120&fit=crop',
    createdAt: new Date()
  },
  {
    id: 'usr-op-arcor',
    companyId: 'comp-arcor',
    name: 'Operador Layes Cristian',
    email: 'operador@arcor.com',
    role: 'OPERADOR',
    phone: '+54 2323 42-1202',
    active: true,
    authProvider: 'CREDENTIALS',
    initialPasswordAssignedByAdmin: 'Operador2026!',
    mustChangePassword: true,
    passwordChangeCount: 0,
    avatarUrl: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=120&h=120&fit=crop',
    createdAt: new Date()
  }
];

// ------------------------------------------------------------------------------
// CLIENTES (SEDES / PLANTAS) PRECONFIGURADAS POR EMPRESA
// ------------------------------------------------------------------------------
export const PRECONFIGURED_CLIENTS: Client[] = [
  {
    id: 'cli-quilmes-1',
    companyId: 'comp-quilmes',
    name: 'Planta Elaboración Quilmes Centro',
    cuit: '30-50001234-9',
    address: 'Av. 12 de Octubre 100, Quilmes',
    contactName: 'Ing. Carlos Rossi',
    contactPhone: '+54 11 4365-7010',
    contactEmail: 'crossi@quilmes.com.ar',
    createdAt: new Date()
  },
  {
    id: 'cli-andreani-1',
    companyId: 'comp-andreani',
    name: 'Nave Logística E-Commerce Norlog',
    cuit: '30-65432109-8',
    address: 'Ruta 9 Km 37, Benavídez',
    contactName: 'Lic. Martín Gómez',
    contactPhone: '+54 11 4480-9050',
    contactEmail: 'mgomez@andreani.com',
    createdAt: new Date()
  },
  {
    id: 'cli-arcor-1',
    companyId: 'comp-arcor',
    name: 'Centro de Distribución Arcor Luján',
    cuit: '30-50274263-5',
    address: 'Ruta 6 Km 162, Luján',
    contactName: 'Ing. Andrea Benítez',
    contactPhone: '+54 2323 42-1250',
    contactEmail: 'abenitez@arcor.com',
    createdAt: new Date()
  }
];

// ------------------------------------------------------------------------------
// AUTOELEVADORES INICIALES POR EMPRESA (FLOTAS DE DEMOSTRACIÓN Y PRUEBA)
// ------------------------------------------------------------------------------
export const PRECONFIGURED_MACHINES: Machine[] = [
  // Flota Cervecería Quilmes
  {
    id: 'mac-quilmes-1',
    companyId: 'comp-quilmes',
    internalCode: 'HYSTER Nº 8',
    qrCodeToken: 'QR-QUILMES-HYS08',
    serialNumber: 'D177B04821K',
    brand: 'Hyster',
    model: 'H50FT',
    type: 'COMBUSTION_GLP',
    mastType: 'TRIPLEX',
    capacityKg: 2500,
    currentHours: 10940.0,
    clientId: 'cli-quilmes-1',
    status: 'OPERATIVO',
    maintenancePlans: [
      {
        id: 'mp-hys8-250',
        machineId: 'mac-quilmes-1',
        intervalHours: 250,
        name: 'Service Preventivo 250 hs',
        description: 'Cambio de aceite hidráulico, filtro de aire y engrase general',
        lastServiceHours: 10750.0,
        nextDueHours: 11000.0,
        toleranceHours: 30,
        isActive: true
      }
    ]
  },
  {
    id: 'mac-quilmes-2',
    companyId: 'comp-quilmes',
    internalCode: 'TOYOTA 02',
    qrCodeToken: 'QR-QUILMES-TOY02',
    serialNumber: '8FGU25-61298',
    brand: 'Toyota',
    model: '8FGU25',
    type: 'COMBUSTION_GLP',
    mastType: 'TRIPLEX',
    capacityKg: 2500,
    currentHours: 4320.5,
    clientId: 'cli-quilmes-1',
    status: 'OPERATIVO',
    maintenancePlans: [
      {
        id: 'mp-toy2-250',
        machineId: 'mac-quilmes-2',
        intervalHours: 250,
        name: 'Service Preventivo 250 hs',
        description: 'Inspección de bujías, aceite de motor y filtro de aceite',
        lastServiceHours: 4250.0,
        nextDueHours: 4500.0,
        toleranceHours: 30,
        isActive: true
      }
    ]
  },
  {
    id: 'mac-quilmes-3',
    companyId: 'comp-quilmes',
    internalCode: 'CATERPILLAR DP-25',
    qrCodeToken: 'QR-QUILMES-CAT25',
    serialNumber: 'CT25-901823',
    brand: 'Caterpillar',
    model: 'DP25N',
    type: 'DIESEL',
    mastType: 'TRIPLEX',
    capacityKg: 2500,
    currentHours: 12480.0,
    clientId: 'cli-quilmes-1',
    status: 'EN_REPARACION',
    maintenancePlans: [
      {
        id: 'mp-cat25-500',
        machineId: 'mac-quilmes-3',
        intervalHours: 500,
        name: 'Service Preventivo Mayor 500 hs',
        description: 'Filtros de combustible diesel, purga de agua y calibración de inyectores',
        lastServiceHours: 12000.0,
        nextDueHours: 12500.0,
        toleranceHours: 30,
        isActive: true
      }
    ]
  },
  {
    id: 'mac-quilmes-4',
    companyId: 'comp-quilmes',
    internalCode: 'STILL RX20-16',
    qrCodeToken: 'QR-QUILMES-STL16',
    serialNumber: '516210009812',
    brand: 'Still',
    model: 'RX20-16',
    type: 'ELECTRICO',
    mastType: 'TRIPLEX',
    capacityKg: 1600,
    currentHours: 3410.0,
    clientId: 'cli-quilmes-1',
    status: 'OPERATIVO',
    maintenancePlans: [
      {
        id: 'mp-stl16-250',
        machineId: 'mac-quilmes-4',
        intervalHours: 250,
        name: 'Chequeo de Batería y Mástil',
        description: 'Control de densidad de electrolito, escobillas y tensión de cadenas',
        lastServiceHours: 3250.0,
        nextDueHours: 3500.0,
        toleranceHours: 25,
        isActive: true
      }
    ]
  },
  {
    id: 'mac-quilmes-5',
    companyId: 'comp-quilmes',
    internalCode: 'LINDE H25T',
    qrCodeToken: 'QR-QUILMES-LIN25',
    serialNumber: 'H2X393T04128',
    brand: 'Linde',
    model: 'H25T-02',
    type: 'COMBUSTION_GLP',
    mastType: 'DUPLEX',
    capacityKg: 2500,
    currentHours: 6720.0,
    clientId: 'cli-quilmes-1',
    status: 'OPERATIVO',
    maintenancePlans: [
      {
        id: 'mp-lin25-250',
        machineId: 'mac-quilmes-5',
        intervalHours: 250,
        name: 'Mantenimiento Preventivo Bimestral',
        description: 'Sistema hidrostático, regulación de frenos y lubricación de dirección',
        lastServiceHours: 6500.0,
        nextDueHours: 6750.0,
        toleranceHours: 30,
        isActive: true
      }
    ]
  },

  // Flota Andreani Norlog
  {
    id: 'mac-andreani-1',
    companyId: 'comp-andreani',
    internalCode: 'LINDE E-01',
    qrCodeToken: 'QR-ANDREANI-LIN01',
    serialNumber: 'H2X386B00192',
    brand: 'Linde',
    model: 'E20P',
    type: 'ELECTRICO',
    mastType: 'TRIPLEX',
    capacityKg: 2000,
    currentHours: 2150.0,
    clientId: 'cli-andreani-1',
    status: 'OPERATIVO',
    maintenancePlans: [
      {
        id: 'mp-lin1-500',
        machineId: 'mac-andreani-1',
        intervalHours: 500,
        name: 'Inspección Eléctrica 500 hs',
        description: 'Revisión celda a celda de batería, escobillas y frenos regenerativos',
        lastServiceHours: 2000.0,
        nextDueHours: 2500.0,
        toleranceHours: 40,
        isActive: true
      }
    ]
  },
  {
    id: 'mac-andreani-2',
    companyId: 'comp-andreani',
    internalCode: 'CROWN FC-04',
    qrCodeToken: 'QR-ANDREANI-CRW04',
    serialNumber: '9A183921',
    brand: 'Crown',
    model: 'FC5200',
    type: 'ELECTRICO',
    mastType: 'CUADRUPLEX',
    capacityKg: 2500,
    currentHours: 5820.0,
    clientId: 'cli-andreani-1',
    status: 'OPERATIVO',
    maintenancePlans: [
      {
        id: 'mp-crw4-250',
        machineId: 'mac-andreani-2',
        intervalHours: 250,
        name: 'Service Preventivo 250 hs',
        description: 'Engrase de pistas de mástil y chequeo de cadenas',
        lastServiceHours: 5750.0,
        nextDueHours: 6000.0,
        toleranceHours: 30,
        isActive: true
      }
    ]
  },
  {
    id: 'mac-andreani-3',
    companyId: 'comp-andreani',
    internalCode: 'JUNGHEINRICH ETV 214',
    qrCodeToken: 'QR-ANDREANI-JUNG14',
    serialNumber: '91583019',
    brand: 'Jungheinrich',
    model: 'ETV 214',
    type: 'ELECTRICO',
    mastType: 'TRIPLEX',
    capacityKg: 1400,
    currentHours: 4190.0,
    clientId: 'cli-andreani-1',
    status: 'OPERATIVO',
    maintenancePlans: [
      {
        id: 'mp-jung14-500',
        machineId: 'mac-andreani-3',
        intervalHours: 500,
        name: 'Alineación de Mástil Retráctil y Guiado',
        description: 'Calibración de sensores de altura, dirección por cable y frenos electromagnéticos',
        lastServiceHours: 4000.0,
        nextDueHours: 4500.0,
        toleranceHours: 35,
        isActive: true
      }
    ]
  },
  {
    id: 'mac-andreani-4',
    companyId: 'comp-andreani',
    internalCode: 'BT REFLEX RRE160',
    qrCodeToken: 'QR-ANDREANI-BT16',
    serialNumber: '6298144',
    brand: 'BT / Toyota',
    model: 'RRE160',
    type: 'ELECTRICO',
    mastType: 'TRIPLEX',
    capacityKg: 1600,
    currentHours: 6185.0,
    clientId: 'cli-andreani-1',
    status: 'BLOQUEADO_LOTO',
    maintenancePlans: [
      {
        id: 'mp-bt16-250',
        machineId: 'mac-andreani-4',
        intervalHours: 250,
        name: 'Revisión Preventiva de Rodadura',
        description: 'Chequeo de ruedas de carga poliuretano, holguras de horquillas y nivel hidráulico',
        lastServiceHours: 5950.0,
        nextDueHours: 6200.0,
        toleranceHours: 25,
        isActive: true
      }
    ]
  },
  {
    id: 'mac-andreani-5',
    companyId: 'comp-andreani',
    internalCode: 'TOYOTA 8FBE18',
    qrCodeToken: 'QR-ANDREANI-TOY18',
    serialNumber: '8FBE18-12490',
    brand: 'Toyota',
    model: '8FBE18 3 Ruedas',
    type: 'ELECTRICO',
    mastType: 'TRIPLEX',
    capacityKg: 1800,
    currentHours: 1940.0,
    clientId: 'cli-andreani-1',
    status: 'OPERATIVO',
    maintenancePlans: [
      {
        id: 'mp-toy18-250',
        machineId: 'mac-andreani-5',
        intervalHours: 250,
        name: 'Control Periódico 250 hs',
        description: 'Verificación de corte de elevación, cinturón de seguridad y baliza destellante',
        lastServiceHours: 1750.0,
        nextDueHours: 2000.0,
        toleranceHours: 30,
        isActive: true
      }
    ]
  },

  // Flota Arcor Luján
  {
    id: 'mac-arcor-1',
    companyId: 'comp-arcor',
    internalCode: 'YALE GLP-1',
    qrCodeToken: 'QR-ARCOR-YAL01',
    serialNumber: 'B875B01928C',
    brand: 'Yale',
    model: 'GLP25MX',
    type: 'COMBUSTION_GLP',
    mastType: 'TRIPLEX',
    capacityKg: 2500,
    currentHours: 8730.0,
    clientId: 'cli-arcor-1',
    status: 'OPERATIVO',
    maintenancePlans: [
      {
        id: 'mp-yal1-250',
        machineId: 'mac-arcor-1',
        intervalHours: 250,
        name: 'Service Preventivo 250 hs',
        description: 'Cambio de fluidos y chequeo de sujeción de garrafa GLP',
        lastServiceHours: 8500.0,
        nextDueHours: 8750.0,
        toleranceHours: 30,
        isActive: true
      }
    ]
  },
  {
    id: 'mac-arcor-2',
    companyId: 'comp-arcor',
    internalCode: 'TOYOTA 8FGF20',
    qrCodeToken: 'QR-ARCOR-TOY20',
    serialNumber: '8FGF20-55120',
    brand: 'Toyota',
    model: '8FGF20',
    type: 'COMBUSTION_GLP',
    mastType: 'TRIPLEX',
    capacityKg: 2000,
    currentHours: 5120.0,
    clientId: 'cli-arcor-1',
    status: 'OPERATIVO',
    maintenancePlans: [
      {
        id: 'mp-toy20-250',
        machineId: 'mac-arcor-2',
        intervalHours: 250,
        name: 'Service Preventivo 250 hs',
        description: 'Cambio de aceite motor 15W40 y filtros de aire primario/secundario',
        lastServiceHours: 5000.0,
        nextDueHours: 5250.0,
        toleranceHours: 30,
        isActive: true
      }
    ]
  },
  {
    id: 'mac-arcor-3',
    companyId: 'comp-arcor',
    internalCode: 'KOMATSU FG25T',
    qrCodeToken: 'QR-ARCOR-KOM25',
    serialNumber: 'M256-781920',
    brand: 'Komatsu',
    model: 'FG25T-16',
    type: 'COMBUSTION_GLP',
    mastType: 'TRIPLEX',
    capacityKg: 2500,
    currentHours: 9480.0,
    clientId: 'cli-arcor-1',
    status: 'OPERATIVO',
    maintenancePlans: [
      {
        id: 'mp-kom25-500',
        machineId: 'mac-arcor-3',
        intervalHours: 500,
        name: 'Inspección de Transmisión Hidráulica',
        description: 'Chequeo de convertidor de par, fluido ATF y zapatas de freno',
        lastServiceHours: 9000.0,
        nextDueHours: 9500.0,
        toleranceHours: 40,
        isActive: true
      }
    ]
  },
  {
    id: 'mac-arcor-4',
    companyId: 'comp-arcor',
    internalCode: 'HYSTER J2.5XN',
    qrCodeToken: 'QR-ARCOR-HYSJ25',
    serialNumber: 'A276N08412',
    brand: 'Hyster',
    model: 'J2.5XN',
    type: 'ELECTRICO',
    mastType: 'TRIPLEX',
    capacityKg: 2500,
    currentHours: 3950.0,
    clientId: 'cli-arcor-1',
    status: 'EN_REPARACION',
    maintenancePlans: [
      {
        id: 'mp-hysj25-250',
        machineId: 'mac-arcor-4',
        intervalHours: 250,
        name: 'Service Preventivo 250 hs',
        description: 'Revisión de contactores y cilindro de elevación central',
        lastServiceHours: 3800.0,
        nextDueHours: 4050.0,
        toleranceHours: 30,
        isActive: true
      }
    ]
  },
  {
    id: 'mac-arcor-5',
    companyId: 'comp-arcor',
    internalCode: 'HELI CPCD30',
    qrCodeToken: 'QR-ARCOR-HELI30',
    serialNumber: '010300M129',
    brand: 'Heli',
    model: 'CPCD30',
    type: 'DIESEL',
    mastType: 'DUPLEX',
    capacityKg: 3000,
    currentHours: 7120.0,
    clientId: 'cli-arcor-1',
    status: 'OPERATIVO',
    maintenancePlans: [
      {
        id: 'mp-heli30-250',
        machineId: 'mac-arcor-5',
        intervalHours: 250,
        name: 'Service Motor Diesel 250 hs',
        description: 'Cambio de aceite, filtro de petróleo y engrase de maza trasera',
        lastServiceHours: 7000.0,
        nextDueHours: 7250.0,
        toleranceHours: 30,
        isActive: true
      }
    ]
  }
];

// ------------------------------------------------------------------------------
// REPUESTOS INICIALES POR EMPRESA
// ------------------------------------------------------------------------------
export const PRECONFIGURED_PARTS: Part[] = [
  {
    id: 'prt-q1',
    companyId: 'comp-quilmes',
    sku: 'FLT-ACE-HYS',
    name: 'Filtro de Aceite Motor Hyster H50FT',
    category: 'FILTRO',
    stockQuantity: 12,
    minStockAlert: 4,
    unitCost: 18500,
    location: 'Depósito Central - Rack B1'
  },
  {
    id: 'prt-q2',
    companyId: 'comp-quilmes',
    sku: 'ACE-HID-ISO68',
    name: 'Aceite Hidráulico ISO 68 (Balde 20L)',
    category: 'FLUIDO',
    stockQuantity: 8,
    minStockAlert: 3,
    unitCost: 92000,
    location: 'Depósito Lubricantes'
  },
  {
    id: 'prt-a1',
    companyId: 'comp-andreani',
    sku: 'CON-BATERIA-320',
    name: 'Conector REMA 320A Batería Tracción',
    category: 'BATERIA',
    stockQuantity: 6,
    minStockAlert: 2,
    unitCost: 45000,
    location: 'Pañol Eléctrico - Norlog'
  }
];

// ------------------------------------------------------------------------------
// CLASE GESTORA DE DATOS REALES MULTI-EMPRESA
// ------------------------------------------------------------------------------
export class DataService {
  private static isBrowser(): boolean {
    return typeof window !== 'undefined';
  }

  // Inicializa el almacenamiento limpio con empresas y datos si es la primera vez
  public static ensureInitialized() {
    if (!this.isBrowser()) return;

    const initialized = localStorage.getItem(STORAGE_KEYS.INITIALIZED);
    if (!initialized) {
      // 1. Empresas
      localStorage.setItem(STORAGE_KEYS.COMPANIES, JSON.stringify(PRECONFIGURED_COMPANIES));
      localStorage.setItem(STORAGE_KEYS.ACTIVE_COMPANY, PRECONFIGURED_COMPANIES[0].id);

      // 2. Usuarios
      localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(PRECONFIGURED_ROLE_USERS));

      // 3. Clientes / Sedes
      localStorage.setItem(STORAGE_KEYS.CLIENTS, JSON.stringify(PRECONFIGURED_CLIENTS));

      // 4. Autoelevadores
      localStorage.setItem(STORAGE_KEYS.MACHINES, JSON.stringify(PRECONFIGURED_MACHINES));

      // 5. Repuestos
      localStorage.setItem(STORAGE_KEYS.PARTS, JSON.stringify(PRECONFIGURED_PARTS));

      // 6. OTs y Checklists vacíos
      localStorage.setItem(STORAGE_KEYS.WORK_ORDERS, JSON.stringify([]));
      localStorage.setItem(STORAGE_KEYS.CHECKLISTS, JSON.stringify([]));

      localStorage.setItem(STORAGE_KEYS.INITIALIZED, 'true');
    }
  }

  // ----------------------------------------------------------------------------
  // GESTIÓN DE EMPRESAS (TENANTS)
  // ----------------------------------------------------------------------------
  public static getCompanies(): Company[] {
    if (!this.isBrowser()) return PRECONFIGURED_COMPANIES;
    this.ensureInitialized();
    try {
      const data = localStorage.getItem(STORAGE_KEYS.COMPANIES);
      const list: Company[] = data ? JSON.parse(data) : PRECONFIGURED_COMPANIES;
      return list.map(c => ({
        ...c,
        subscriptionStatus: c.subscriptionStatus || 'ACTIVE',
        maxMachines: c.maxMachines ?? (c.plan === 'ENTERPRISE' ? 999 : c.plan === 'STARTER' ? 5 : 25),
        maxUsers: c.maxUsers ?? (c.plan === 'ENTERPRISE' ? 999 : c.plan === 'STARTER' ? 12 : 60)
      }));
    } catch {
      return PRECONFIGURED_COMPANIES;
    }
  }

  public static getActiveCompanyId(): string {
    if (!this.isBrowser()) return PRECONFIGURED_COMPANIES[0].id;
    this.ensureInitialized();
    const saved = localStorage.getItem(STORAGE_KEYS.ACTIVE_COMPANY);
    return saved || PRECONFIGURED_COMPANIES[0].id;
  }

  public static setActiveCompanyId(companyId: string): void {
    if (!this.isBrowser()) return;
    localStorage.setItem(STORAGE_KEYS.ACTIVE_COMPANY, companyId);
  }

  public static getActiveCompany(): Company {
    const list = this.getCompanies();
    const activeId = this.getActiveCompanyId();
    return list.find(c => c.id === activeId) || list[0] || PRECONFIGURED_COMPANIES[0];
  }

  public static saveCompany(companyData: Partial<Company> & { name: string; cuit: string }): Company {
    const companies = this.getCompanies();
    let savedCompany: Company;

    if (companyData.id) {
      const idx = companies.findIndex(c => c.id === companyData.id);
      if (idx !== -1) {
        savedCompany = { ...companies[idx], ...companyData, id: companyData.id };
        companies[idx] = savedCompany;
      } else {
        savedCompany = {
          id: companyData.id,
          name: companyData.name,
          cuit: companyData.cuit,
          slug: companyData.slug || companyData.name.toLowerCase().replace(/[^a-z0-9]/g, '-'),
          address: companyData.address || '',
          contactEmail: companyData.contactEmail || '',
          contactPhone: companyData.contactPhone || '',
          logoUrl: companyData.logoUrl,
          plan: companyData.plan || 'PROFESSIONAL',
          subscriptionStatus: companyData.subscriptionStatus || 'UNPAID',
          billingProvider: companyData.billingProvider,
          subscriptionExpiresAt: companyData.subscriptionExpiresAt,
          maxMachines: companyData.maxMachines ?? 25,
          maxUsers: companyData.maxUsers ?? 60,
          ownerUserId: companyData.ownerUserId,
          active: companyData.active !== undefined ? companyData.active : true,
          settings: companyData.settings || {
            shiftPattern: 'THREE_SHIFTS',
            alertEmails: [],
            lotoAutoTrigger: true,
            allowOfflineSync: true,
            requireSupervisorSignature: false
          },
          createdAt: new Date()
        };
        companies.push(savedCompany);
      }
    } else {
      const newId = `comp-${Date.now()}`;
      savedCompany = {
        id: newId,
        name: companyData.name,
        cuit: companyData.cuit,
        slug: companyData.slug || companyData.name.toLowerCase().replace(/[^a-z0-9]/g, '-'),
        address: companyData.address || '',
        contactEmail: companyData.contactEmail || '',
        contactPhone: companyData.contactPhone || '',
        logoUrl: companyData.logoUrl,
        plan: companyData.plan || 'PROFESSIONAL',
        subscriptionStatus: companyData.subscriptionStatus || 'UNPAID',
        billingProvider: companyData.billingProvider,
        subscriptionExpiresAt: companyData.subscriptionExpiresAt,
        maxMachines: companyData.maxMachines ?? 25,
        maxUsers: companyData.maxUsers ?? 60,
        ownerUserId: companyData.ownerUserId,
        active: true,
        settings: companyData.settings || {
          shiftPattern: 'THREE_SHIFTS',
          alertEmails: [],
          lotoAutoTrigger: true,
          allowOfflineSync: true,
          requireSupervisorSignature: false
        },
        createdAt: new Date()
      };
      companies.push(savedCompany);
    }

    if (this.isBrowser()) {
      localStorage.setItem(STORAGE_KEYS.COMPANIES, JSON.stringify(companies));
    }
    return savedCompany;
  }

  public static deleteCompany(companyId: string): void {
    if (!this.isBrowser()) return;
    if (['comp-quilmes', 'comp-andreani', 'comp-arcor'].includes(companyId)) {
      console.warn('Protección activa: Las empresas base de demostración no pueden eliminarse.');
      return;
    }
    const companies = this.getCompanies().filter(c => c.id !== companyId);
    localStorage.setItem(STORAGE_KEYS.COMPANIES, JSON.stringify(companies));
    
    // Si la empresa eliminada era la activa, cambiar a la primera existente
    if (this.getActiveCompanyId() === companyId && companies.length > 0) {
      this.setActiveCompanyId(companies[0].id);
    }
  }

  // ----------------------------------------------------------------------------
  // GESTIÓN DE CLIENTES / SEDES (FILTRADOS POR EMPRESA)
  // ----------------------------------------------------------------------------
  public static getClients(companyId?: string): Client[] {
    if (!this.isBrowser()) return [];
    this.ensureInitialized();
    try {
      const data = localStorage.getItem(STORAGE_KEYS.CLIENTS);
      const list: Client[] = data ? JSON.parse(data) : [];
      const targetCompany = companyId || this.getActiveCompanyId();

      if (targetCompany === 'ALL') return list;
      return list.filter(c => c.companyId === targetCompany);
    } catch {
      return [];
    }
  }

  public static saveClient(clientData: Partial<Client> & { name: string; cuit: string }): Client {
    const clients = this.getClients('ALL');
    const activeCompanyId = this.getActiveCompanyId();
    let savedClient: Client;

    if (clientData.id) {
      const idx = clients.findIndex(c => c.id === clientData.id);
      if (idx !== -1) {
        savedClient = { ...clients[idx], ...clientData, id: clientData.id };
        clients[idx] = savedClient;
      } else {
        savedClient = {
          id: clientData.id,
          companyId: clientData.companyId || activeCompanyId,
          name: clientData.name,
          cuit: clientData.cuit,
          address: clientData.address || '',
          contactName: clientData.contactName || '',
          contactPhone: clientData.contactPhone || '',
          contactEmail: clientData.contactEmail || '',
          createdAt: new Date()
        };
        clients.push(savedClient);
      }
    } else {
      savedClient = {
        id: `cli-${Date.now()}`,
        companyId: clientData.companyId || activeCompanyId,
        name: clientData.name,
        cuit: clientData.cuit,
        address: clientData.address || '',
        contactName: clientData.contactName || '',
        contactPhone: clientData.contactPhone || '',
        contactEmail: clientData.contactEmail || '',
        createdAt: new Date()
      };
      clients.push(savedClient);
    }

    if (this.isBrowser()) {
      localStorage.setItem(STORAGE_KEYS.CLIENTS, JSON.stringify(clients));
    }
    return savedClient;
  }

  public static deleteClient(clientId: string): void {
    if (!this.isBrowser()) return;
    const clients = this.getClients('ALL').filter(c => c.id !== clientId);
    localStorage.setItem(STORAGE_KEYS.CLIENTS, JSON.stringify(clients));
  }

  // ----------------------------------------------------------------------------
  // GESTIÓN DE AUTOELEVADORES (FILTRADOS POR EMPRESA)
  // ----------------------------------------------------------------------------
  public static getMachines(companyId?: string): Machine[] {
    if (!this.isBrowser()) return [];
    this.ensureInitialized();
    try {
      const data = localStorage.getItem(STORAGE_KEYS.MACHINES);
      let machines: Machine[] = data ? JSON.parse(data) : [];
      const clients = this.getClients('ALL');
      const targetCompany = companyId || this.getActiveCompanyId();

      // Normalizar token QR si falta (sin reasignar empresa ajena)
      machines = machines.map(m => ({
        ...m,
        qrCodeToken: m.qrCodeToken || `QR-${m.internalCode.replace(/[^a-zA-Z0-9]/g, '')}`
      }));

      // Filtrar por empresa
      const filtered = targetCompany === 'ALL' 
        ? machines 
        : machines.filter(m => m.companyId === targetCompany);

      // Consultar órdenes de trabajo activas
      let activeWorkOrders: WorkOrder[] = [];
      try {
        const rawWo = localStorage.getItem(STORAGE_KEYS.WORK_ORDERS);
        if (rawWo) activeWorkOrders = JSON.parse(rawWo);
      } catch {}

      return filtered.map(m => {
        if (!m.client && m.clientId) {
          m.client = clients.find(c => c.id === m.clientId);
        }

        const hasBlockingOt = activeWorkOrders.some(wo => 
          wo.machineId === m.id &&
          (wo.status === 'PENDIENTE' || wo.status === 'ASIGNADA' || wo.status === 'EN_CURSO') &&
          (wo.priority === 'URGENTE_MAQUINA_PARADA' || wo.type === 'AUXILIO' || wo.type === 'CORRECTIVO')
        );

        if (hasBlockingOt && m.status === 'OPERATIVO') {
          m.status = 'EN_REPARACION';
        }

        return m;
      });
    } catch {
      return [];
    }
  }

  public static saveMachine(machineData: Partial<Machine> & { internalCode: string; serialNumber: string }): Machine {
    const machines = this.getMachines('ALL');
    const clients = this.getClients('ALL');
    const activeCompanyId = this.getActiveCompanyId();
    let savedMachine: Machine;

    const assignedClient = clients.find(c => c.id === machineData.clientId);
    const targetCompanyId = machineData.companyId || activeCompanyId;
    const qrToken = machineData.qrCodeToken || `QR-${machineData.internalCode.replace(/[^a-zA-Z0-9]/g, '')}-${Date.now().toString().slice(-4)}`;

    if (machineData.id) {
      const idx = machines.findIndex(m => m.id === machineData.id);
      if (idx !== -1) {
        savedMachine = {
          ...machines[idx],
          ...machineData,
          companyId: targetCompanyId,
          qrCodeToken: machines[idx].qrCodeToken || qrToken,
          client: assignedClient,
          id: machineData.id
        };
        machines[idx] = savedMachine;
      } else {
        savedMachine = {
          id: machineData.id,
          companyId: targetCompanyId,
          qrCodeToken: qrToken,
          internalCode: machineData.internalCode,
          serialNumber: machineData.serialNumber,
          brand: machineData.brand || 'Genérica',
          model: machineData.model || 'Estándar',
          type: machineData.type || 'COMBUSTION_GLP',
          mastType: machineData.mastType || 'TRIPLEX',
          capacityKg: machineData.capacityKg || 2500,
          currentHours: machineData.currentHours || 0.0,
          clientId: machineData.clientId || '',
          status: machineData.status || 'OPERATIVO',
          client: assignedClient,
          maintenancePlans: machineData.maintenancePlans || [
            {
              id: `mp-${Date.now()}`,
              machineId: machineData.id,
              intervalHours: 250,
              name: 'Service Preventivo 250 hs',
              description: 'Cambio de fluidos y filtros de fabricante',
              lastServiceHours: 0,
              nextDueHours: (machineData.currentHours || 0) + 250,
              toleranceHours: 30,
              isActive: true
            }
          ]
        };
        machines.push(savedMachine);
      }
    } else {
      const newId = `mac-${Date.now()}`;
      savedMachine = {
        id: newId,
        companyId: targetCompanyId,
        qrCodeToken: qrToken,
        internalCode: machineData.internalCode,
        serialNumber: machineData.serialNumber,
        brand: machineData.brand || 'Toyota',
        model: machineData.model || 'Estándar',
        type: machineData.type || 'COMBUSTION_GLP',
        mastType: machineData.mastType || 'TRIPLEX',
        capacityKg: machineData.capacityKg || 2500,
        currentHours: machineData.currentHours || 0.0,
        clientId: machineData.clientId || '',
        status: machineData.status || 'OPERATIVO',
        client: assignedClient,
        maintenancePlans: [
          {
            id: `mp-${newId}-250`,
            machineId: newId,
            intervalHours: 250,
            name: 'Service Preventivo 250 hs',
            description: 'Mantenimiento preventivo básico de fabricante',
            lastServiceHours: 0,
            nextDueHours: (machineData.currentHours || 0) + 250,
            toleranceHours: 30,
            isActive: true
          }
        ]
      };
      machines.push(savedMachine);
    }

    if (this.isBrowser()) {
      localStorage.setItem(STORAGE_KEYS.MACHINES, JSON.stringify(machines));
    }
    return savedMachine;
  }

  public static deleteMachine(machineId: string): void {
    if (!this.isBrowser()) return;
    const machines = this.getMachines('ALL').filter(m => m.id !== machineId);
    localStorage.setItem(STORAGE_KEYS.MACHINES, JSON.stringify(machines));
  }

  public static updateMachineHorometer(machineId: string, newHours: number): void {
    if (!this.isBrowser()) return;
    const machines = this.getMachines('ALL');
    const idx = machines.findIndex(m => m.id === machineId || m.internalCode === machineId);
    if (idx !== -1) {
      machines[idx].currentHours = newHours;
      localStorage.setItem(STORAGE_KEYS.MACHINES, JSON.stringify(machines));
    }
  }

  // ----------------------------------------------------------------------------
  // GESTIÓN DE USUARIOS Y ROLES (FILTRADOS POR EMPRESA)
  // ----------------------------------------------------------------------------
  public static getUsers(companyId?: string): User[] {
    if (!this.isBrowser()) return PRECONFIGURED_ROLE_USERS;
    this.ensureInitialized();
    try {
      const data = localStorage.getItem(STORAGE_KEYS.USERS);
      const list: User[] = data ? JSON.parse(data) : PRECONFIGURED_ROLE_USERS;
      const targetCompany = companyId || this.getActiveCompanyId();

      if (targetCompany === 'ALL') return list;
      // Aislamiento estricto: solo usuarios que pertenecen exactamente a la empresa activa
      return list.filter(u => u.companyId === targetCompany);
    } catch {
      return PRECONFIGURED_ROLE_USERS;
    }
  }

  public static saveUser(userData: Partial<User> & { name: string; email: string; role: UserRole }): User {
    const users = this.getUsers('ALL');
    const activeCompanyId = this.getActiveCompanyId();
    let savedUser: User;

    const targetCompanyId =
      userData.role === 'SUPERADMIN'
        ? undefined
        : ('companyId' in userData ? userData.companyId : activeCompanyId);

    if (userData.id) {
      const idx = users.findIndex(u => u.id === userData.id);
      if (idx !== -1) {
        savedUser = { ...users[idx], ...userData, companyId: targetCompanyId, id: userData.id };
        users[idx] = savedUser;
      } else {
        savedUser = {
          id: userData.id,
          companyId: targetCompanyId,
          name: userData.name,
          email: userData.email,
          role: userData.role,
          phone: userData.phone || '',
          dni: userData.dni,
          jobTitle: userData.jobTitle,
          invitedByUserId: userData.invitedByUserId,
          active: userData.active !== undefined ? userData.active : true,
          authProvider: userData.authProvider || 'CREDENTIALS',
          googleId: userData.googleId,
          avatarUrl: userData.avatarUrl,
          initialPasswordAssignedByAdmin: userData.initialPasswordAssignedByAdmin || '123456',
          mustChangePassword: userData.mustChangePassword ?? true,
          passwordChangeCount: userData.passwordChangeCount ?? 0,
          createdAt: new Date()
        };
        users.push(savedUser);
      }
    } else {
      savedUser = {
        id: `usr-${Date.now()}`,
        companyId: targetCompanyId,
        name: userData.name,
        email: userData.email,
        role: userData.role,
        phone: userData.phone || '',
        dni: userData.dni,
        jobTitle: userData.jobTitle,
        invitedByUserId: userData.invitedByUserId,
        active: userData.active !== undefined ? userData.active : true,
        authProvider: userData.authProvider || 'CREDENTIALS',
        googleId: userData.googleId,
        avatarUrl: userData.avatarUrl,
        initialPasswordAssignedByAdmin: userData.initialPasswordAssignedByAdmin || 'Clave2026!',
        mustChangePassword: userData.mustChangePassword ?? true,
        passwordChangeCount: userData.passwordChangeCount ?? 0,
        createdAt: new Date()
      };
      users.push(savedUser);
    }

    if (this.isBrowser()) {
      localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
    }
    return savedUser;
  }

  public static deleteUser(userId: string): void {
    if (!this.isBrowser()) return;
    const users = this.getUsers('ALL').filter(u => u.id !== userId);
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
  }

  // ----------------------------------------------------------------------------
  // GESTIÓN DE ÓRDENES DE TRABAJO (TALLER) (FILTRADAS POR EMPRESA)
  // ----------------------------------------------------------------------------
  public static getWorkOrders(companyId?: string): WorkOrder[] {
    if (!this.isBrowser()) return [];
    this.ensureInitialized();
    try {
      const data = localStorage.getItem(STORAGE_KEYS.WORK_ORDERS);
      const list: WorkOrder[] = data ? JSON.parse(data) : [];
      const targetCompany = companyId || this.getActiveCompanyId();

      if (targetCompany === 'ALL') return list;
      return list.filter(w => w.companyId === targetCompany);
    } catch {
      return [];
    }
  }

  public static saveWorkOrder(woData: Partial<WorkOrder>): WorkOrder {
    const workOrders = this.getWorkOrders('ALL');
    const machines = this.getMachines('ALL');
    const technicians = this.getUsers('ALL').filter(u => u.role === 'TECNICO');
    const activeCompanyId = this.getActiveCompanyId();

    const machine = machines.find(m => m.id === woData.machineId);
    const tech = technicians.find(t => t.id === woData.technicianId);
    const targetCompanyId = woData.companyId || machine?.companyId || activeCompanyId;

    let savedWo: WorkOrder;

    if (woData.id) {
      const idx = workOrders.findIndex(w => w.id === woData.id);
      if (idx !== -1) {
        savedWo = { ...workOrders[idx], ...woData, companyId: targetCompanyId, machine, technician: tech, id: woData.id } as WorkOrder;
        workOrders[idx] = savedWo;
      } else {
        savedWo = {
          id: woData.id,
          companyId: targetCompanyId,
          otNumber: woData.otNumber || Math.floor(1000 + Math.random() * 9000),
          machineId: woData.machineId || '',
          technicianId: woData.technicianId,
          type: woData.type || 'PREVENTIVO',
          priority: woData.priority || 'MEDIA',
          status: woData.status || 'PENDIENTE',
          reportedIssue: woData.reportedIssue,
          hoursAtService: woData.hoursAtService || machine?.currentHours || 0,
          partsUsed: woData.partsUsed || [],
          checklistItems: woData.checklistItems || [],
          machine,
          technician: tech,
          createdAt: new Date()
        };
        workOrders.push(savedWo);
      }
    } else {
      const nextOtNum = workOrders.length > 0 ? Math.max(...workOrders.map(w => w.otNumber)) + 1 : 1001;
      savedWo = {
        id: `wo-${Date.now()}`,
        companyId: targetCompanyId,
        otNumber: nextOtNum,
        machineId: woData.machineId || '',
        technicianId: woData.technicianId,
        type: woData.type || 'PREVENTIVO',
        priority: woData.priority || 'MEDIA',
        status: woData.technicianId ? 'ASIGNADA' : 'PENDIENTE',
        reportedIssue: woData.reportedIssue,
        hoursAtService: woData.hoursAtService || machine?.currentHours || 0,
        partsUsed: [],
        checklistItems: [],
        machine,
        technician: tech,
        createdAt: new Date()
      };
      workOrders.unshift(savedWo);
    }

    if (this.isBrowser()) {
      localStorage.setItem(STORAGE_KEYS.WORK_ORDERS, JSON.stringify(workOrders));

      // Sincronización automática de estado y horómetro de la máquina
      if (savedWo.machineId) {
        const rawMachines = localStorage.getItem(STORAGE_KEYS.MACHINES);
        if (rawMachines) {
          const machinesList: Machine[] = JSON.parse(rawMachines);
          const targetIdx = machinesList.findIndex(m => m.id === savedWo.machineId);

          if (targetIdx !== -1) {
            const target = machinesList[targetIdx];

            if (savedWo.status === 'FINALIZADA') {
              const hasOtherOpenUrgent = workOrders.some(w => 
                w.id !== savedWo.id &&
                w.machineId === target.id &&
                (w.status === 'PENDIENTE' || w.status === 'ASIGNADA' || w.status === 'EN_CURSO') &&
                (w.priority === 'URGENTE_MAQUINA_PARADA' || w.type === 'AUXILIO' || w.type === 'CORRECTIVO')
              );

              target.status = hasOtherOpenUrgent ? 'EN_REPARACION' : 'OPERATIVO';

              if (savedWo.hoursAtService && savedWo.hoursAtService >= target.currentHours) {
                target.currentHours = savedWo.hoursAtService;
              }

              if (target.maintenancePlans) {
                target.maintenancePlans = target.maintenancePlans.map(plan => ({
                  ...plan,
                  lastServiceHours: target.currentHours,
                  nextDueHours: target.currentHours + plan.intervalHours
                }));
              }
            } else if (
              savedWo.status === 'PENDIENTE' || 
              savedWo.status === 'ASIGNADA' || 
              savedWo.status === 'EN_CURSO'
            ) {
              if (
                savedWo.priority === 'URGENTE_MAQUINA_PARADA' || 
                savedWo.type === 'AUXILIO' || 
                savedWo.type === 'CORRECTIVO'
              ) {
                target.status = 'EN_REPARACION';
              }
            }

            machinesList[targetIdx] = target;
            localStorage.setItem(STORAGE_KEYS.MACHINES, JSON.stringify(machinesList));
          }
        }
      }

      // Descontar repuestos si se finalizó
      if (savedWo.status === 'FINALIZADA' && savedWo.partsUsed && savedWo.partsUsed.length > 0) {
        const rawParts = localStorage.getItem(STORAGE_KEYS.PARTS);
        if (rawParts) {
          const partsList: Part[] = JSON.parse(rawParts);
          savedWo.partsUsed.forEach(item => {
            const pIdx = partsList.findIndex(p => p.id === item.partId);
            if (pIdx !== -1) {
              partsList[pIdx].stockQuantity = Math.max(0, partsList[pIdx].stockQuantity - item.quantityUsed);
            }
          });
          localStorage.setItem(STORAGE_KEYS.PARTS, JSON.stringify(partsList));
        }
      }
    }
    return savedWo;
  }

  public static deleteWorkOrder(woId: string): void {
    if (!this.isBrowser()) return;
    const workOrders = this.getWorkOrders('ALL').filter(w => w.id !== woId);
    localStorage.setItem(STORAGE_KEYS.WORK_ORDERS, JSON.stringify(workOrders));
  }

  // ----------------------------------------------------------------------------
  // GESTIÓN DE PLANILLAS DE TURNO REGISTRADAS (CHECKLISTS POR EMPRESA)
  // ----------------------------------------------------------------------------
  public static getChecklists(companyId?: string): CompanyShiftChecklistSubmission[] {
    if (!this.isBrowser()) return [];
    this.ensureInitialized();
    try {
      const data = localStorage.getItem(STORAGE_KEYS.CHECKLISTS);
      const list: CompanyShiftChecklistSubmission[] = data ? JSON.parse(data) : [];
      const targetCompany = companyId || this.getActiveCompanyId();

      if (targetCompany === 'ALL') return list;
      return list.filter(c => c.companyId === targetCompany);
    } catch {
      return [];
    }
  }

  public static saveChecklist(submission: CompanyShiftChecklistSubmission): void {
    const list = this.getChecklists('ALL');
    const activeCompanyId = this.getActiveCompanyId();
    const withCompany: CompanyShiftChecklistSubmission = {
      ...submission,
      companyId: submission.companyId || activeCompanyId
    };

    list.unshift(withCompany);
    if (this.isBrowser()) {
      localStorage.setItem(STORAGE_KEYS.CHECKLISTS, JSON.stringify(list));
    }

    // Actualizar horómetro de la máquina correspondiente
    const machines = this.getMachines('ALL');
    const machine = machines.find(m => m.id === submission.machineId || m.internalCode === submission.machineCode);
    if (machine) {
      this.saveMachine({
        ...machine,
        currentHours: submission.finalHours
      });
    }
  }

  // ----------------------------------------------------------------------------
  // GESTIÓN DE REPUESTOS (FILTRADOS POR EMPRESA)
  // ----------------------------------------------------------------------------
  public static getParts(companyId?: string): Part[] {
    if (!this.isBrowser()) return [];
    this.ensureInitialized();
    try {
      const data = localStorage.getItem(STORAGE_KEYS.PARTS);
      const list: Part[] = data ? JSON.parse(data) : [];
      const targetCompany = companyId || this.getActiveCompanyId();

      if (targetCompany === 'ALL') return list;
      return list.filter(p => p.companyId === targetCompany);
    } catch {
      return [];
    }
  }

  public static savePart(partData: Partial<Part> & { sku: string; name: string }): Part {
    const parts = this.getParts('ALL');
    const activeCompanyId = this.getActiveCompanyId();
    let savedPart: Part;

    const targetCompanyId = partData.companyId || activeCompanyId;

    if (partData.id) {
      const idx = parts.findIndex(p => p.id === partData.id);
      if (idx !== -1) {
        savedPart = { ...parts[idx], ...partData, companyId: targetCompanyId, id: partData.id } as Part;
        parts[idx] = savedPart;
      } else {
        savedPart = {
          id: partData.id,
          companyId: targetCompanyId,
          sku: partData.sku,
          name: partData.name,
          category: partData.category || 'FILTRO',
          stockQuantity: partData.stockQuantity || 0,
          minStockAlert: partData.minStockAlert || 5,
          unitCost: partData.unitCost || 0,
          location: partData.location || 'Depósito General'
        };
        parts.push(savedPart);
      }
    } else {
      savedPart = {
        id: `prt-${Date.now()}`,
        companyId: targetCompanyId,
        sku: partData.sku,
        name: partData.name,
        category: partData.category || 'FILTRO',
        stockQuantity: partData.stockQuantity || 0,
        minStockAlert: partData.minStockAlert || 5,
        unitCost: partData.unitCost || 0,
        location: partData.location || 'Depósito General'
      };
      parts.push(savedPart);
    }

    if (this.isBrowser()) {
      localStorage.setItem(STORAGE_KEYS.PARTS, JSON.stringify(parts));
    }
    return savedPart;
  }

  public static deletePart(partId: string): void {
    if (!this.isBrowser()) return;
    const parts = this.getParts('ALL').filter(p => p.id !== partId);
    localStorage.setItem(STORAGE_KEYS.PARTS, JSON.stringify(parts));
  }
}
