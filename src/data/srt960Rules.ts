// ==============================================================================
// REGLAS Y CHECKLISTS OFICIALES RES. SRT 960/2015 & IRAM 8411 / 8412-1
// Pipeline de Cumplimiento Diario para Operadores de Autoelevadores en Argentina
// ==============================================================================

import { 
  OperatorCredential, 
  PreOpCheckItem, 
  OperationalRule, 
  ShiftEndProcedure 
} from '../types/srt960';

// Credencial de Ejemplo Activa de Operador Homologado
export const MOCK_OPERATOR_CREDENTIAL: OperatorCredential = {
  operatorName: 'Gonzalo Sebastián Ferreyra',
  operatorDni: '34.582.910',
  photoUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&h=200&fit=crop&crop=faces',
  issueDate: '2026-03-01',
  expirationDate: '2027-03-01',
  equipmentTypesAllowed: [
    'CLASE 1: Eléctrico Contrapesado',
    'CLASE 4: Combustión Interna Gas GLP',
    'CLASE 5: Combustión Interna Diésel'
  ],
  medicalClearanceDate: '2026-02-15',
  medicalClearanceValid: true,
  trainingLastDate: '2026-02-28',
  trainingValid: true,
  employerCuit: '30-50001091-2',
  employerName: 'Cervecería & Maltería Quilmes S.A.'
};

// ------------------------------------------------------------------------------
// ETAPA 2: ITEMS DE INSPECCIÓN PRE-OPERACIONAL
// ------------------------------------------------------------------------------
export const INITIAL_PRE_OP_CHECKS: PreOpCheckItem[] = [
  // MODO: MOTOR APAGADO (ENGINE_OFF) - Estructural y Seguridad Pasiva
  {
    id: 'CHK_FOPS_ROPS',
    category: 'STRUCTURAL_AND_PASSIVE_SAFETY',
    mode: 'ENGINE_OFF',
    item: 'Estructura de cabina / Pórtico de seguridad (FOPS/ROPS)',
    condition: 'Sin deformaciones, roturas, fisuras ni corrosión severa en perfiles ni anclajes.',
    criticality: 'HIGH',
    status: 'CONFORME'
  },
  {
    id: 'CHK_FORKS',
    category: 'STRUCTURAL_AND_PASSIVE_SAFETY',
    mode: 'ENGINE_OFF',
    item: 'Horquillas y talón portante',
    condition: 'Sin fisuras ni curvaturas asimétricas; desgaste en talón < 10% del espesor original; seguros de traba de pasadores operativos.',
    criticality: 'HIGH',
    status: 'CONFORME'
  },
  {
    id: 'CHK_CHAINS_MAST',
    category: 'STRUCTURAL_AND_PASSIVE_SAFETY',
    mode: 'ENGINE_OFF',
    item: 'Cadenas de elevación y mástil',
    condition: 'Tensión simétrica en cadenas, lubricación homogénea, sin eslabones agrietados ni mangueras estranguladas.',
    criticality: 'HIGH',
    status: 'CONFORME'
  },
  {
    id: 'CHK_TIRES',
    category: 'STRUCTURAL_AND_PASSIVE_SAFETY',
    mode: 'ENGINE_OFF',
    item: 'Neumáticos / Ruedas macizas',
    condition: 'Presión según manual de fábrica (si aplica aire), banda de rodamiento íntegra, sin cortes profundos, bulones ajustados.',
    criticality: 'MEDIUM',
    status: 'CONFORME'
  },
  {
    id: 'CHK_FIRE_EXTINGUISHER',
    category: 'STRUCTURAL_AND_PASSIVE_SAFETY',
    mode: 'ENGINE_OFF',
    item: 'Extintor tipo triclase (ABC)',
    condition: 'Capacidad adecuada instalada en soporte firme, con precinto intacto, manómetro en rango verde y prueba hidráulica / carga anual vigente.',
    criticality: 'HIGH',
    status: 'CONFORME'
  },
  {
    id: 'CHK_LOAD_PLATE',
    category: 'STRUCTURAL_AND_PASSIVE_SAFETY',
    mode: 'ENGINE_OFF',
    item: 'Placa de capacidad y carga (IRAM 8412-1)',
    condition: 'Legible, presente en cabina, en idioma castellano y en unidades SIMELA (kg/mm).',
    criticality: 'HIGH',
    status: 'CONFORME'
  },

  // MODO: MOTOR APAGADO (ENGINE_OFF) - Fluidos y Fuente de Energía
  {
    id: 'CHK_FLUID_LEAKS',
    category: 'FLUIDS_AND_POWER_SOURCE',
    mode: 'ENGINE_OFF',
    item: 'Detección de pérdidas de fluidos',
    condition: 'Cero goteo de aceite hidráulico, refrigerante, líquido de frenos o combustible debajo del chasis.',
    criticality: 'HIGH',
    status: 'CONFORME'
  },
  {
    id: 'CHK_FLUID_LEVELS',
    category: 'FLUIDS_AND_POWER_SOURCE',
    mode: 'ENGINE_OFF',
    item: 'Niveles de servicio',
    condition: 'Niveles de aceite hidráulico, de motor y refrigerante dentro de rangos marcados por fabricante.',
    criticality: 'MEDIUM',
    status: 'CONFORME'
  },
  {
    id: 'CHK_LPG_OR_BATTERY',
    category: 'FLUIDS_AND_POWER_SOURCE',
    mode: 'ENGINE_OFF',
    item: 'Fuente de alimentación (GLP / Batería)',
    condition: 'Garrafa GLP asegurada con abrazaderas, sin pérdidas con detector/solución jabonosa y válvula cerrada al apagar // Batería eléctrica sin sulfato, cables íntegros y retenes de banco cerrados.',
    criticality: 'HIGH',
    status: 'CONFORME'
  },

  // MODO: MOTOR EN MARCHA (ENGINE_RUNNING) - Controles y Mandos Operativos
  {
    id: 'CHK_SEATBELT',
    category: 'OPERATING_CONTROLS_AND_SYSTEMS',
    mode: 'ENGINE_RUNNING',
    item: 'Cinturón de seguridad',
    condition: 'Anclaje firme, retráctil operativo y traba funcional sin trabamiento involuntario.',
    criticality: 'HIGH',
    status: 'CONFORME'
  },
  {
    id: 'CHK_BACKUP_ALARM',
    category: 'OPERATING_CONTROLS_AND_SYSTEMS',
    mode: 'ENGINE_RUNNING',
    item: 'Alarma acústica de marcha atrás',
    condition: 'Activación automática inmediata al colocar reversa con sonido audible por encima del ruido ambiental.',
    criticality: 'HIGH',
    status: 'CONFORME'
  },
  {
    id: 'CHK_LIGHTING_BEACON',
    category: 'OPERATING_CONTROLS_AND_SYSTEMS',
    mode: 'ENGINE_RUNNING',
    item: 'Luces de trabajo y baliza destellante',
    condition: 'Baliza estroboscópica ámbar funcionando; luces delanteras, traseras y testigos de freno operativos.',
    criticality: 'HIGH',
    status: 'CONFORME'
  },
  {
    id: 'CHK_HORN',
    category: 'OPERATING_CONTROLS_AND_SYSTEMS',
    mode: 'ENGINE_RUNNING',
    item: 'Bocina de advertencia',
    condition: 'Accionamiento inmediato y tono nítido.',
    criticality: 'HIGH',
    status: 'CONFORME'
  },
  {
    id: 'CHK_BRAKES',
    category: 'OPERATING_CONTROLS_AND_SYSTEMS',
    mode: 'ENGINE_RUNNING',
    item: 'Frenos de servicio y de mano (estacionamiento)',
    condition: 'Freno de pedal detiene el autoelevador sin desvíos de trayectoria; freno de mano inmoviliza el vehículo a plena carga.',
    criticality: 'HIGH',
    status: 'CONFORME'
  },
  {
    id: 'CHK_STEERING',
    category: 'OPERATING_CONTROLS_AND_SYSTEMS',
    mode: 'ENGINE_RUNNING',
    item: 'Dirección hidráulica',
    condition: 'Giro continuo sin puntos duros ni juego excesivo en el volante.',
    criticality: 'HIGH',
    status: 'CONFORME'
  },
  {
    id: 'CHK_HYDRAULIC_OPERATION',
    category: 'OPERATING_CONTROLS_AND_SYSTEMS',
    mode: 'ENGINE_RUNNING',
    item: 'Circuitos de izaje, inclinación y accesorios',
    condition: 'Movimiento suave sin cabeceos, caídas de presión ni vibraciones anómalas en los cilindros.',
    criticality: 'HIGH',
    status: 'CONFORME'
  }
];

// ------------------------------------------------------------------------------
// ETAPA 3: NORMAS OPERATIVAS Y PROHIBICIONES (Res. SRT 960/15 Art. 11-15)
// ------------------------------------------------------------------------------
export const SRT_OPERATIONAL_RULES: OperationalRule[] = [
  // Prohibiciones Críticas
  {
    id: 'NO_PERSON_LIFTING',
    type: 'PROHIBITION',
    title: 'Prohibición de Elevación de Personas',
    description: 'Prohibido elevar personas sobre las horquillas, pallets o partes estructurales no homologadas.',
    penaltyOrAction: 'DETENCIÓN INMEDIATA (IMMEDIATE_SHUTDOWN)',
    normativeRef: 'Res. SRT 960/15 Art. 11'
  },
  {
    id: 'NO_PEDESTRIAN_UNDER_LOAD',
    type: 'PROHIBITION',
    title: 'Zona de Exclusión Bajo Carga',
    description: 'Prohibida la permanencia o circulación de peatones debajo de cargas elevadas.',
    penaltyOrAction: 'DESPEJAR PERÍMETRO (CLEAR_PERIMETER)',
    normativeRef: 'Res. SRT 960/15 Art. 12'
  },
  {
    id: 'NO_DISTRACTIONS',
    type: 'PROHIBITION',
    title: 'Cero Elementos de Distracción',
    description: 'Prohibido el uso de telefonía móvil, auriculares o elementos de distracción durante la conducción.',
    penaltyOrAction: 'REVOCACIÓN DE AUTORIZACIÓN DE TURNO (REVOKE_SESSION)',
    normativeRef: 'Res. SRT 960/15 Art. 13'
  },
  {
    id: 'NO_SHARED_LIFTING',
    type: 'PROHIBITION',
    title: 'Prohibición de Izaje Compartido no Autorizado',
    description: 'Prohibido levantar una misma carga simultáneamente entre dos autoelevadores sin cálculo técnico de ingeniería previo.',
    penaltyOrAction: 'ABORTAR OPERACIÓN (ABORT_OPERATION)',
    normativeRef: 'Res. SRT 960/15 Art. 14'
  },

  // Estándares de Circulación
  {
    id: 'MAST_TILT_AND_HEIGHT_IN_TRANSIT',
    type: 'CIRCULATION_STANDARD',
    title: 'Altura de Traslación & Inclinación',
    description: 'Transporte de carga a una altura del suelo entre 15 cm y 20 cm, con mástil inclinado hacia atrás.',
    penaltyOrAction: 'Ajuste obligatorio a 15-20 cm de despeje',
    normativeRef: 'Res. SRT 960/15 Art. 15.a'
  },
  {
    id: 'REVERSE_ON_OBSTRUCTED_VIEW',
    type: 'CIRCULATION_STANDARD',
    title: 'Conducción en Reversa por Visión Obstruida',
    description: 'Si la altura de la carga impide la visibilidad hacia adelante, la traslación debe realizarse obligatoriamente en reversa con espejos y alarma activa.',
    penaltyOrAction: 'Modo de manejo obligatorio en retroceso',
    normativeRef: 'Res. SRT 960/15 Art. 15.b'
  },
  {
    id: 'RAMP_TRANSIT_DIRECTION',
    type: 'CIRCULATION_STANDARD',
    title: 'Sentido de Marcha en Rampas y Pendientes',
    description: 'En pendientes y rampas: circular siempre con la carga orientada hacia la parte alta (subir hacia adelante, bajar marcha atrás si está cargado).',
    penaltyOrAction: 'Carga siempre mirando hacia la cima',
    normativeRef: 'Res. SRT 960/15 Art. 15.c'
  },
  {
    id: 'SPEED_LIMITS_DEMARCATION',
    type: 'CIRCULATION_STANDARD',
    title: 'Velocidad & Sendas Señalizadas',
    description: 'Respetar límites de velocidad fijados por Seguridad e Higiene de la planta (máx. 10 km/h en pasillos, 5 km/h en cruces) y circular exclusivamente por sendas demarcadas.',
    penaltyOrAction: 'Monitoreo de telemetría y senda segura',
    normativeRef: 'Res. SRT 960/15 Art. 15.d'
  }
];

// ------------------------------------------------------------------------------
// ETAPA 4: PROCEDIMIENTO DE FIN DE TURNO Y ESTACIONAMIENTO
// ------------------------------------------------------------------------------
export const SHIFT_END_PROCEDURES: ShiftEndProcedure[] = [
  {
    actionId: 'PARK_LOCATION',
    requirement: 'Estacionar únicamente en dársenas designadas, sin obstruir salidas de emergencia, extintores, tableros eléctricos ni pasillos peatonales.',
    completed: false
  },
  {
    actionId: 'PARK_CONFIG',
    requirement: 'Apoyar las horquillas completamente planas sobre el suelo, aplicar freno de mano y neutralizar mandos hidráulicos.',
    completed: false
  },
  {
    actionId: 'KEY_REMOVAL',
    requirement: 'Detener el motor y retirar la llave de contacto o desconectar código de seguridad para evitar uso por personal no autorizado.',
    completed: false
  },
  {
    actionId: 'DAILY_LOG_SUBMISSION',
    requirement: 'Firmar la planilla digital de checklist diario, registrar horómetro final y asentar cualquier novedad técnica.',
    completed: false
  }
];
