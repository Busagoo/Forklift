// ==============================================================================
// DATOS DE PRUEBA / MOCK DATA PARA LA FLOTA DE AUTOELEVADORES
// ==============================================================================

import { Client, Machine, Part, WorkOrder, User } from '../types/gmao';
import { generateChecklistForMachine } from './standardChecklist';

export const MOCK_USERS: User[] = [
  {
    id: 'u-1',
    name: 'Roberto Gómez',
    email: 'roberto.gomez@tallerforklift.com',
    role: 'COORDINADOR',
    phone: '+54 11 4589-2211',
    active: true,
    authProvider: 'CREDENTIALS',
    avatarUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=120&h=120&fit=crop&crop=faces',
    mustChangePassword: false,
    passwordChangeCount: 1, // Ya la cambió una vez
    initialPasswordAssignedByAdmin: 'Admin2026!',
    lastLoginAt: new Date()
  },
  {
    id: 'u-2',
    name: 'Martín Benítez',
    email: 'martin.tecnico@tallerforklift.com',
    role: 'TECNICO',
    phone: '+54 11 6321-7788',
    active: true,
    authProvider: 'CREDENTIALS',
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&h=120&fit=crop&crop=faces',
    mustChangePassword: true,
    passwordChangeCount: 0, // Clave inicial dada por el jefe (pendiente de cambio)
    initialPasswordAssignedByAdmin: 'Tecnico123!',
    lastLoginAt: new Date()
  },
  {
    id: 'u-noriega',
    name: 'Juan Noriega',
    email: 'jnoriega.operador@quilmes.com',
    role: 'OPERADOR',
    phone: '+54 11 5590-1122',
    active: true,
    authProvider: 'CREDENTIALS',
    avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=120&h=120&fit=crop&crop=faces',
    mustChangePassword: false,
    passwordChangeCount: 1,
    lastLoginAt: new Date()
  },
  {
    id: 'u-layes',
    name: 'Diego Layes',
    email: 'dlayes.operador@quilmes.com',
    role: 'OPERADOR',
    phone: '+54 11 4488-3344',
    active: true,
    authProvider: 'CREDENTIALS',
    avatarUrl: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=120&h=120&fit=crop&crop=faces',
    mustChangePassword: false,
    passwordChangeCount: 1,
    lastLoginAt: new Date()
  },
  {
    id: 'u-zarate',
    name: 'Carlos Zárate',
    email: 'czarate.operador@quilmes.com',
    role: 'OPERADOR',
    phone: '+54 11 6677-8899',
    active: true,
    authProvider: 'CREDENTIALS',
    avatarUrl: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=120&h=120&fit=crop&crop=faces',
    mustChangePassword: false,
    passwordChangeCount: 1,
    lastLoginAt: new Date()
  },
  {
    id: 'u-3',
    name: 'Gonzalo Ferreyra',
    email: 'gonzalo.operador@quilmes.com',
    role: 'TECNICO',
    phone: '+54 11 5112-9900',
    active: true,
    authProvider: 'GOOGLE',
    googleId: 'google-oauth-10928374',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&h=120&fit=crop&crop=faces',
    mustChangePassword: false,
    passwordChangeCount: 0,
    lastLoginAt: new Date()
  }
];

export const MOCK_CLIENTS: Client[] = [
  {
    id: 'c-1',
    name: 'Cervecería & Maltería Quilmes S.A.',
    cuit: '30-50001091-2',
    address: 'Av. 12 de Octubre 100, Quilmes, Bs As',
    contactName: 'Ing. Carlos Méndez',
    contactPhone: '+54 11 4253-9000',
    contactEmail: 'cmendez@quilmes.com.ar',
    createdAt: new Date('2023-01-15')
  },
  {
    id: 'c-2',
    name: 'Arcor S.A.I.C. - Centro de Distribución',
    cuit: '30-50279317-5',
    address: 'Ruta 9 Km 42, Benavídez, Bs As',
    contactName: 'Mariana Rossi (Jefa de Depósito)',
    contactPhone: '+54 11 4736-2200',
    contactEmail: 'mrossi@arcor.com',
    createdAt: new Date('2023-03-20')
  },
  {
    id: 'c-3',
    name: 'Logística Andreani - Planta Tortuguitas',
    cuit: '30-52825852-1',
    address: 'Parque Industrial OKS, Malvinas Argentinas',
    contactName: 'Esteban Falcone',
    contactPhone: '+54 11 5289-4000',
    contactEmail: 'efalcone@andreani.com',
    createdAt: new Date('2023-05-10')
  }
];

export const MOCK_PARTS: Part[] = [
  {
    id: 'p-1',
    sku: 'FLT-ACE-01',
    name: 'Filtro de Aceite Motor (Toyota 4Y / 1DZ)',
    category: 'FILTRO',
    stockQuantity: 28,
    minStockAlert: 10,
    unitCost: 18.5,
    location: 'Estantería A-02'
  },
  {
    id: 'p-2',
    sku: 'FLT-AIR-02',
    name: 'Filtro de Aire Primario Ciclónico Donalson',
    category: 'FILTRO',
    stockQuantity: 14,
    minStockAlert: 8,
    unitCost: 32.0,
    location: 'Estantería A-04'
  },
  {
    id: 'p-3',
    sku: 'ACE-HID-VG46',
    name: 'Aceite Hidráulico ISO VG 46 (Bidón 20 Lts)',
    category: 'FLUIDO',
    stockQuantity: 45,
    minStockAlert: 15,
    unitCost: 65.0,
    location: 'Depósito Químicos'
  },
  {
    id: 'p-4',
    sku: 'CON-AND-350',
    name: 'Conector de Batería Anderson SB 350A Gris',
    category: 'ELECTRICO',
    stockQuantity: 12,
    minStockAlert: 5,
    unitCost: 24.0,
    location: 'Gaveta E-11'
  },
  {
    id: 'p-5',
    sku: 'MNG-HID-38',
    name: 'Manguera R2AT 3/8" 2 Malla con Terminales Prensados',
    category: 'HIDRAULICA',
    stockQuantity: 9,
    minStockAlert: 4,
    unitCost: 48.0,
    location: 'Rack Mangueras'
  },
  {
    id: 'p-6',
    sku: 'CAD-BL644',
    name: 'Cadena de Elevación Tipo Leaf BL644 (Tira 3 Mts)',
    category: 'TRACCION',
    stockQuantity: 6,
    minStockAlert: 2,
    unitCost: 110.0,
    location: 'Rack Cadenas'
  }
];

export const MOCK_MACHINES: Machine[] = [
  {
    id: 'm-0',
    companyId: 'comp-quilmes',
    serialNumber: 'H2.5TX-A977B10284',
    internalCode: 'HYSTER Nº 8',
    brand: 'Hyster',
    model: 'Fortens H2.5TX (Quilmes)',
    type: 'COMBUSTION_GLP',
    mastType: 'TRIPLEX',
    capacityKg: 2500,
    currentHours: 10940.0,
    clientId: 'c-1',
    status: 'OPERATIVO',
    client: MOCK_CLIENTS[0],
    maintenancePlans: [
      {
        id: 'mp-h8-250',
        machineId: 'm-0',
        intervalHours: 250,
        name: 'Service 250 hs (Aceite Motor, Filtros y Engrase)',
        description: 'Mantenimiento preventivo periódico estándar según Check.xls.',
        lastServiceHours: 10750,
        nextDueHours: 11000,
        toleranceHours: 30,
        isActive: true
      }
    ]
  },
  {
    id: 'm-1',
    companyId: 'comp-quilmes',
    serialNumber: '8FGU25-61294',
    internalCode: 'AE-014',
    brand: 'Toyota',
    model: '8FGU25',
    type: 'COMBUSTION_GLP',
    mastType: 'TRIPLEX',
    capacityKg: 2500,
    currentHours: 1988.5, // Le faltan 11.5 hs para el service mayor de 2.000 hs (ALERTA AMARILLA)
    clientId: 'c-1',
    status: 'OPERATIVO',
    client: MOCK_CLIENTS[0],
    maintenancePlans: [
      {
        id: 'mp-1',
        machineId: 'm-1',
        intervalHours: 250,
        name: 'Service Preventivo 250 hs',
        description: 'Cambio de aceite de motor, filtros y engrase de mástil.',
        lastServiceHours: 1750,
        nextDueHours: 2000,
        toleranceHours: 30,
        isActive: true
      }
    ]
  },
  {
    id: 'm-2',
    companyId: 'comp-andreani',
    serialNumber: 'LINDE-E20P-8841',
    internalCode: 'AE-022',
    brand: 'Linde',
    model: 'E20P',
    type: 'ELECTRICO',
    mastType: 'TRIPLEX',
    capacityKg: 2000,
    currentHours: 1018.0, // Pasó las 1.000 hs! (ALERTA ROJA - VENCIDO por 18 hs)
    clientId: 'c-2',
    status: 'OPERATIVO',
    client: MOCK_CLIENTS[1],
    maintenancePlans: [
      {
        id: 'mp-2',
        machineId: 'm-2',
        intervalHours: 500,
        name: 'Service Integral Eléctrico 500/1000 hs',
        description: 'Revisión celda a celda, sopleteado de contactores, revisión de mástil.',
        lastServiceHours: 500,
        nextDueHours: 1000,
        toleranceHours: 30,
        isActive: true
      }
    ]
  },
  {
    id: 'm-3',
    companyId: 'comp-quilmes',
    serialNumber: 'HYSTER-H50FT-4412',
    internalCode: 'AE-031',
    brand: 'Hyster',
    model: 'H50FT Fortens',
    type: 'DIESEL',
    mastType: 'DUPLEX',
    capacityKg: 2500,
    currentHours: 3410.0,
    clientId: 'c-1',
    status: 'EN_REPARACION', // Máquina parada por rotura de manguera de elevación
    client: MOCK_CLIENTS[0],
    maintenancePlans: [
      {
        id: 'mp-3',
        machineId: 'm-3',
        intervalHours: 250,
        name: 'Service Preventivo 250 hs',
        description: 'Mantenimiento preventivo diésel estándar.',
        lastServiceHours: 3250,
        nextDueHours: 3500,
        toleranceHours: 30,
        isActive: true
      }
    ]
  },
  {
    id: 'm-4',
    companyId: 'comp-andreani',
    serialNumber: 'CROWN-RC5500-119',
    internalCode: 'AE-045',
    brand: 'Crown',
    model: 'RC 5500 (Hombre Parado)',
    type: 'ELECTRICO',
    mastType: 'CUADRUPLEX',
    capacityKg: 1800,
    currentHours: 420.0, // Restan 80 hs (OPTIMO)
    clientId: 'c-3',
    status: 'OPERATIVO',
    client: MOCK_CLIENTS[2],
    maintenancePlans: [
      {
        id: 'mp-4',
        machineId: 'm-4',
        intervalHours: 250,
        name: 'Service Preventivo 250 hs',
        description: 'Inspección de ruedas motrices y frenos electromagnéticos.',
        lastServiceHours: 250,
        nextDueHours: 500,
        toleranceHours: 30,
        isActive: true
      }
    ]
  },
  {
    id: 'm-5',
    companyId: 'comp-arcor',
    serialNumber: 'YALE-GDP30-908',
    internalCode: 'AE-008',
    brand: 'Yale',
    model: 'GDP30VX',
    type: 'DIESEL',
    mastType: 'TRIPLEX',
    capacityKg: 3000,
    currentHours: 5120.0,
    clientId: 'c-2',
    status: 'INACTIVO', // En taller para overhaul mayor
    client: MOCK_CLIENTS[1],
    maintenancePlans: [
      {
        id: 'mp-5',
        machineId: 'm-5',
        intervalHours: 500,
        name: 'Service Preventivo 500 hs',
        description: 'Service preventivo programado.',
        lastServiceHours: 5000,
        nextDueHours: 5500,
        toleranceHours: 30,
        isActive: true
      }
    ]
  }
];

export const MOCK_WORK_ORDERS: WorkOrder[] = [
  {
    id: 'wo-101',
    otNumber: 1042,
    machineId: 'm-1',
    technicianId: 'u-2',
    type: 'PREVENTIVO',
    priority: 'MEDIA',
    status: 'EN_CURSO',
    reportedIssue: 'Service Preventivo 2.000 hs programado por horómetro (1.988 hs)',
    hoursAtService: 1988.5,
    machine: MOCK_MACHINES[0],
    technician: MOCK_USERS[1],
    createdAt: new Date('2026-10-14T08:00:00'),
    partsUsed: [
      {
        partId: 'p-1',
        part: MOCK_PARTS[0],
        quantityUsed: 1,
        unitCostAtTime: 18.5
      },
      {
        partId: 'p-3',
        part: MOCK_PARTS[2],
        quantityUsed: 2,
        unitCostAtTime: 65.0
      }
    ],
    checklistItems: generateChecklistForMachine('COMBUSTION_GLP')
  },
  {
    id: 'wo-102',
    otNumber: 1041,
    machineId: 'm-3',
    technicianId: 'u-3',
    type: 'CORRECTIVO',
    priority: 'URGENTE_MAQUINA_PARADA',
    status: 'ASIGNADA',
    reportedIssue: 'Manguera hidráulica del mástil reventó durante descarga de camión. Pérdida de fluido y máquina frenada.',
    hoursAtService: 3410.0,
    machine: MOCK_MACHINES[2],
    technician: MOCK_USERS[2],
    createdAt: new Date('2026-10-13T16:30:00'),
    partsUsed: [],
    checklistItems: generateChecklistForMachine('DIESEL')
  },
  {
    id: 'wo-103',
    otNumber: 1040,
    machineId: 'm-2',
    technicianId: 'u-2',
    type: 'PREVENTIVO',
    priority: 'ALTA',
    status: 'PENDIENTE',
    reportedIssue: 'Service VENCIDO por 18 hs (Plan Integral 1.000 hs). Se requiere intervención inmediata.',
    hoursAtService: 1018.0,
    machine: MOCK_MACHINES[1],
    technician: undefined,
    createdAt: new Date('2026-10-14T07:15:00'),
    partsUsed: [],
    checklistItems: generateChecklistForMachine('ELECTRICO')
  }
];
