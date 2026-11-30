// ==============================================================================
// CATÁLOGO MAESTRO DEL CHECKLIST DE LA EMPRESA (23 PUNTOS REALES)
// Extraído de Check.xls y Check (1).xls
// Compatible con Operaciones Diarias por Turno y Res. SRT 960/2015
// ==============================================================================

export type ShiftType = 'TURNO_06_A_14' | 'TURNO_14_A_22' | 'TURNO_22_A_06' | 'TURNO_ESPECIAL';

export type ChecklistFrequency = 'DIARIO_POR_TURNO' | 'SEMANAL_SABADO';

export type ChecklistInputType = 
  | 'NIVEL_5_PUNTOS'
  | 'ESTADO_3_PUNTOS'
  | 'PERDIDAS_2_PUNTOS'
  | 'PRESION_NEUMATICO'
  | 'FILTRO_AIRE_DUAL'
  | 'CORREA_VENTILADOR'
  | 'MATAFUEGO_CARGA'
  | 'UNAS_HORQUILLAS'
  | 'BINARIO_SI_NO';

export type CheckSeverity = 'CRITICAL_LOTO' | 'MAJOR_WARNING' | 'OPERATIONAL';

export interface CompanyChecklistTemplateItem {
  id: number; // 1 al 23
  code: string;
  title: string;
  category: 'FLUIDOS' | 'MOTOR_ENFRIAMIENTO' | 'RODADO' | 'MECANICA_MASTIL' | 'SEGURIDAD' | 'SEGURIDAD_FRENOS' | 'ESTRUCTURAL' | 'MANTENIMIENTO_DIARIO' | 'MANTENIMIENTO_SEMANAL';
  frequency: ChecklistFrequency;
  inputType: ChecklistInputType;
  options: string[];
  recommendedValue: string; // Valor que indica conformidad normal
  criticalValues: string[]; // Valores que disparan alerta / LOTO
  criticality: CheckSeverity;
  srtNormativeRef?: string;
  technicalNote?: string;
}

export const COMPANY_CHECKLIST_23_ITEMS: CompanyChecklistTemplateItem[] = [
  // ----------------------------------------------------------------------------
  // SECCIÓN 1: NIVELES Y FLUIDOS DE OPERACIÓN
  // ----------------------------------------------------------------------------
  {
    id: 1,
    code: 'CHK-01-ACEITE-HIDRAULICO',
    title: 'Nivel de Aceite Sistema Hidraulico',
    category: 'FLUIDOS',
    frequency: 'DIARIO_POR_TURNO',
    inputType: 'NIVEL_5_PUNTOS',
    options: ['Bajo', 'Min.', 'Med.', 'Max.', 'Alto'],
    recommendedValue: 'Max.',
    criticalValues: ['Bajo', 'Alto'],
    criticality: 'MAJOR_WARNING',
    srtNormativeRef: 'Res. SRT 960/15 Art. 17.a',
    technicalNote: 'Verificar con mástil totalmente replegado y uñas al piso.'
  },
  {
    id: 2,
    code: 'CHK-02-ACEITE-MOTOR',
    title: 'Nivel de Aceite de Motor',
    category: 'FLUIDOS',
    frequency: 'DIARIO_POR_TURNO',
    inputType: 'NIVEL_5_PUNTOS',
    options: ['Bajo', 'Min.', 'Med.', 'Max.', 'Alto'],
    recommendedValue: 'Max.',
    criticalValues: ['Bajo'],
    criticality: 'CRITICAL_LOTO',
    srtNormativeRef: 'Res. SRT 960/15 Art. 17.a',
    technicalNote: 'Nivel bajo puede fundir el motor. Inmovilizar si está por debajo del mínimo.'
  },
  {
    id: 3,
    code: 'CHK-03-ACEITE-TRANSMISION',
    title: 'Nivel de Aceite de Transmision',
    category: 'FLUIDOS',
    frequency: 'DIARIO_POR_TURNO',
    inputType: 'NIVEL_5_PUNTOS',
    options: ['Bajo', 'Min.', 'Med.', 'Max.', 'Alto'],
    recommendedValue: 'Med.',
    criticalValues: ['Bajo'],
    criticality: 'MAJOR_WARNING',
    srtNormativeRef: 'Res. SRT 960/15 Art. 17.a'
  },
  {
    id: 4,
    code: 'CHK-04-COMBUSTIBLE',
    title: 'Nivel de Combustible',
    category: 'FLUIDOS',
    frequency: 'DIARIO_POR_TURNO',
    inputType: 'NIVEL_5_PUNTOS',
    options: ['Bajo', 'Min.', 'Med.', 'Max.', 'Alto'],
    recommendedValue: 'Alto',
    criticalValues: ['Bajo'],
    criticality: 'OPERATIONAL',
    srtNormativeRef: 'Operación de Flota',
    technicalNote: 'Reemplazar garrafa GLP o recargar diésel si está en Reserva/Bajo.'
  },
  {
    id: 5,
    code: 'CHK-05-ENFRIAMIENTO-PERDIDAS',
    title: 'Nivel de Sistema de Enfriamiento, Perdidas',
    category: 'FLUIDOS',
    frequency: 'DIARIO_POR_TURNO',
    inputType: 'NIVEL_5_PUNTOS',
    options: ['Bajo', 'Min.', 'Med.', 'Max.', 'Alto'],
    recommendedValue: 'Max.',
    criticalValues: ['Bajo'],
    criticality: 'MAJOR_WARNING',
    srtNormativeRef: 'Res. SRT 960/15 Art. 17.a',
    technicalNote: 'Verificar depósito de recuperación con motor frío.'
  },
  {
    id: 6,
    code: 'CHK-06-ELECTROLITO-BATERIA',
    title: 'Electrolito de la Bateria (semanal)',
    category: 'FLUIDOS',
    frequency: 'SEMANAL_SABADO',
    inputType: 'NIVEL_5_PUNTOS',
    options: ['Bajo', 'Med.', 'Alto'],
    recommendedValue: 'Alto',
    criticalValues: ['Bajo'],
    criticality: 'OPERATIONAL',
    srtNormativeRef: 'Res. SRT 960/15 Art. 17.c',
    technicalNote: 'Control celda a celda semanal. Rellenar únicamente con agua destilada.'
  },
  {
    id: 7,
    code: 'CHK-07-MANGUERAS-RADIADOR',
    title: 'Mangueras de Radiador',
    category: 'MOTOR_ENFRIAMIENTO',
    frequency: 'DIARIO_POR_TURNO',
    inputType: 'ESTADO_3_PUNTOS',
    options: ['Roto', 'C/Per.', 'Norm.'],
    recommendedValue: 'Norm.',
    criticalValues: ['Roto', 'C/Per.'],
    criticality: 'CRITICAL_LOTO',
    srtNormativeRef: 'Res. SRT 960/15 Art. 17.b',
    technicalNote: 'Roto o con pérdidas de refrigerante: Peligro de recalentamiento inminente.'
  },

  // ----------------------------------------------------------------------------
  // SECCIÓN 2: TREN RODANTE Y NEUMÁTICOS
  // ----------------------------------------------------------------------------
  {
    id: 8,
    code: 'CHK-08-ESTADO-CUBIERTAS',
    title: 'Estado de Cubiertas',
    category: 'RODADO',
    frequency: 'DIARIO_POR_TURNO',
    inputType: 'ESTADO_3_PUNTOS',
    options: ['Roto', 'Gastadas', 'Norm.'],
    recommendedValue: 'Norm.',
    criticalValues: ['Roto'],
    criticality: 'MAJOR_WARNING',
    srtNormativeRef: 'IRAM 8411 / Res. SRT 960/15',
    technicalNote: 'Revisar sin desprendimientos de caucho ni bulones flojos.'
  },
  {
    id: 9,
    code: 'CHK-09-PRESION-INFLADO',
    title: 'Presion de Inflado (95 a 105 lbs/in2) (durante el turno)',
    category: 'RODADO',
    frequency: 'DIARIO_POR_TURNO',
    inputType: 'PRESION_NEUMATICO',
    options: ['Desinf.', 'Norm.', 'S/Infl.'],
    recommendedValue: 'Norm.',
    criticalValues: ['Desinf.'],
    criticality: 'MAJOR_WARNING',
    srtNormativeRef: 'IRAM 8411',
    technicalNote: 'Rango nominal en neumáticos inflables: 95 a 105 PSI (6.5 a 7.2 bar).'
  },

  // ----------------------------------------------------------------------------
  // SECCIÓN 3: MÁSTIL, SISTEMA ELÉCTRICO Y FRENOS
  // ----------------------------------------------------------------------------
  {
    id: 10,
    code: 'CHK-10-MASTIL-CARRO-DESPLAZADOR',
    title: 'Control de Mastil, Carro desplasador y Accesorios',
    category: 'MECANICA_MASTIL',
    frequency: 'DIARIO_POR_TURNO',
    inputType: 'ESTADO_3_PUNTOS',
    options: ['Roto', 'Deter.', 'Norm.'],
    recommendedValue: 'Norm.',
    criticalValues: ['Roto'],
    criticality: 'CRITICAL_LOTO',
    srtNormativeRef: 'Res. SRT 960/15 Art. 18.c',
    technicalNote: 'Si el desplazador lateral o mástil no opera o traba, inmovilizar equipo.'
  },
  {
    id: 11,
    code: 'CHK-11-SISTEMA-ELECTRICO',
    title: 'Control de Sistema electrico (luces, bocina, alarmas)',
    category: 'SEGURIDAD',
    frequency: 'DIARIO_POR_TURNO',
    inputType: 'ESTADO_3_PUNTOS',
    options: ['Roto', 'Deter.', 'Norm.'],
    recommendedValue: 'Norm.',
    criticalValues: ['Roto'],
    criticality: 'CRITICAL_LOTO',
    srtNormativeRef: 'Res. SRT 960/15 Art. 18.a',
    technicalNote: 'Baliza estroboscópica, alarma de retroceso y bocina son obligatorias por ley.'
  },
  {
    id: 12,
    code: 'CHK-12-FRENO-MANUAL',
    title: 'Control de Seguridad puesta en marcha (freno manual)',
    category: 'SEGURIDAD_FRENOS',
    frequency: 'DIARIO_POR_TURNO',
    inputType: 'ESTADO_3_PUNTOS',
    options: ['Roto', 'Deter.', 'Norm.'],
    recommendedValue: 'Norm.',
    criticalValues: ['Roto'],
    criticality: 'CRITICAL_LOTO',
    srtNormativeRef: 'Res. SRT 960/15 Art. 18.b',
    technicalNote: 'Freno de estacionamiento debe inmovilizar en rampa al 15% con carga.'
  },
  {
    id: 13,
    code: 'CHK-13-FLUIDO-FRENOS',
    title: 'Nivel de fluidos de freno',
    category: 'SEGURIDAD_FRENOS',
    frequency: 'DIARIO_POR_TURNO',
    inputType: 'NIVEL_5_PUNTOS',
    options: ['Bajo', 'Min.', 'Med.', 'Max.', 'Alto'],
    recommendedValue: 'Max.',
    criticalValues: ['Bajo'],
    criticality: 'CRITICAL_LOTO',
    srtNormativeRef: 'Res. SRT 960/15 Art. 18.b',
    technicalNote: 'Nivel bajo = riesgo de aire en circuito y pérdida total de frenos.'
  },
  {
    id: 14,
    code: 'CHK-14-PERDIDAS-ACEITE',
    title: 'Control perdidas aceite Motor/Hidraulico/Trasmision',
    category: 'FLUIDOS',
    frequency: 'DIARIO_POR_TURNO',
    inputType: 'PERDIDAS_2_PUNTOS',
    options: ['Con Perdidas', 'Sin Perdidas'],
    recommendedValue: 'Sin Perdidas',
    criticalValues: ['Con Perdidas'],
    criticality: 'CRITICAL_LOTO',
    srtNormativeRef: 'Res. SRT 960/15 Art. 17.a',
    technicalNote: 'Prohibido operar con goteo visible en piso de planta o cilindros.'
  },

  // ----------------------------------------------------------------------------
  // SECCIÓN 4: MOTOR, TRANSMISIÓN Y CHASIS
  // ----------------------------------------------------------------------------
  {
    id: 15,
    code: 'CHK-15-CORREAS-VENTILADOR',
    title: 'Estado Correas de Ventilador Ajuste 200 Nm',
    category: 'MOTOR_ENFRIAMIENTO',
    frequency: 'DIARIO_POR_TURNO',
    inputType: 'CORREA_VENTILADOR',
    options: ['Roto', 'Deter.', 'Norm.', 'Floja'],
    recommendedValue: 'Norm.',
    criticalValues: ['Roto'],
    criticality: 'MAJOR_WARNING',
    srtNormativeRef: 'Mantenimiento Preventivo Fabricante'
  },
  {
    id: 16,
    code: 'CHK-16-ESTADO-GENERAL-CABINA',
    title: 'Estado Gral. Del Vehiculo, Cabina,Chasis, Pintura',
    category: 'ESTRUCTURAL',
    frequency: 'DIARIO_POR_TURNO',
    inputType: 'ESTADO_3_PUNTOS',
    options: ['Roto', 'Deter.', 'Norm.'],
    recommendedValue: 'Norm.',
    criticalValues: ['Roto'],
    criticality: 'OPERATIONAL',
    srtNormativeRef: 'Res. SRT 960/15 Art. 16'
  },
  {
    id: 17,
    code: 'CHK-17-SOPLETEO-RADIADOR',
    title: 'Sopleteo de Radiador del Motor',
    category: 'MANTENIMIENTO_DIARIO',
    frequency: 'DIARIO_POR_TURNO',
    inputType: 'BINARIO_SI_NO',
    options: ['Si', 'No'],
    recommendedValue: 'Si',
    criticalValues: [],
    criticality: 'OPERATIONAL',
    technicalNote: 'Limpieza con aire comprimido en seco para evitar taponamiento de panal.'
  },
  {
    id: 18,
    code: 'CHK-18-FILTRO-AIRE',
    title: 'Limpieza de filtro de aire primario y secundario',
    category: 'MANTENIMIENTO_DIARIO',
    frequency: 'DIARIO_POR_TURNO',
    inputType: 'FILTRO_AIRE_DUAL',
    options: ['Prim./ Si', 'Prim./No', 'Sec./Si', 'Sec./No'],
    recommendedValue: 'Prim./ Si',
    criticalValues: [],
    criticality: 'OPERATIONAL',
    technicalNote: 'Sopletear filtro primario desde adentro hacia afuera.'
  },

  // ----------------------------------------------------------------------------
  // SECCIÓN 5: TAREAS SEMANALES (SÁBADO)
  // ----------------------------------------------------------------------------
  {
    id: 19,
    code: 'CHK-19-ENGRASE-SEMANAL',
    title: 'Engrase de Equipo (semanalmente, sabado)',
    category: 'MANTENIMIENTO_SEMANAL',
    frequency: 'SEMANAL_SABADO',
    inputType: 'BINARIO_SI_NO',
    options: ['Si', 'No'],
    recommendedValue: 'Si',
    criticalValues: [],
    criticality: 'OPERATIONAL',
    technicalNote: 'Engrase de alemites: muñones de dirección, perno rey, pistas de mástil.'
  },
  {
    id: 20,
    code: 'CHK-20-LAVADO-SEMANAL',
    title: 'Lavado de Equipo (semanalmente, sabado)',
    category: 'MANTENIMIENTO_SEMANAL',
    frequency: 'SEMANAL_SABADO',
    inputType: 'BINARIO_SI_NO',
    options: ['Si', 'No'],
    recommendedValue: 'Si',
    criticalValues: [],
    criticality: 'OPERATIONAL'
  },
  {
    id: 21,
    code: 'CHK-21-CONTROL-UNAS',
    title: 'Control de uñas (semanalmente, sabado)',
    category: 'MECANICA_MASTIL',
    frequency: 'SEMANAL_SABADO',
    inputType: 'UNAS_HORQUILLAS',
    options: ['Normal', 'Fisurado', 'Desgaste >10%', 'Vencimiento'],
    recommendedValue: 'Normal',
    criticalValues: ['Fisurado', 'Desgaste >10%'],
    criticality: 'CRITICAL_LOTO',
    srtNormativeRef: 'ISO 5057 / Res. SRT 960/15',
    technicalNote: 'Fisuras en talón o desgaste mayor al 10% del espesor = descarte y LOTO.'
  },

  // ----------------------------------------------------------------------------
  // SECCIÓN 6: ELEMENTOS DE EXTINCIÓN Y EMERGENCIAS
  // ----------------------------------------------------------------------------
  {
    id: 22,
    code: 'CHK-22-ESTADO-MATAFUEGO',
    title: 'control estado de Matafuego',
    category: 'SEGURIDAD',
    frequency: 'DIARIO_POR_TURNO',
    inputType: 'MATAFUEGO_CARGA',
    options: ['Carga Max', 'Carga Media', 'Sin Carga'],
    recommendedValue: 'Carga Max',
    criticalValues: ['Sin Carga'],
    criticality: 'CRITICAL_LOTO',
    srtNormativeRef: 'Ley 19.587 / Res. SRT 960/15',
    technicalNote: 'Manómetro en verde, precinto intacto y tarjeta de prueba hidráulica vigente.'
  },
  {
    id: 23,
    code: 'CHK-23-ARNES-MATAFUEGO',
    title: 'Control arnes de sujeción del matafuegos',
    category: 'SEGURIDAD',
    frequency: 'DIARIO_POR_TURNO',
    inputType: 'ESTADO_3_PUNTOS',
    options: ['Roto', 'Deter.', 'Norm.'],
    recommendedValue: 'Norm.',
    criticalValues: ['Roto'],
    criticality: 'MAJOR_WARNING',
    srtNormativeRef: 'Res. SRT 960/15',
    technicalNote: 'El extintor debe estar firmemente sujeto sin riesgo de caída durante tránsito.'
  }
];

// Opciones de Turno utilizadas en plantas de Argentina
export const REAL_COMPANY_SHIFTS = [
  { id: 'TURNO_06_A_14', label: '06 A 14 (Turno Mañana)', start: '06:00', end: '14:00' },
  { id: 'TURNO_14_A_22', label: '14 A 22 (Turno Tarde)', start: '14:00', end: '22:00' },
  { id: 'TURNO_22_A_06', label: '22 A 06 (Turno Noche)', start: '22:00', end: '06:00' }
];
