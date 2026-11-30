// ==============================================================================
// CHECKLIST BASE ESTÁNDAR PARA AUTOELEVADORES / MONTACARGAS
// Clasificado por subsistema y adaptado según motorización (Eléctrico / Combustión)
// ==============================================================================

import { ChecklistSection, ChecklistItemStatus, MachineFuelType } from '../types/gmao';

export interface BaseChecklistTemplateItem {
  id: string;
  section: ChecklistSection;
  taskDescription: string;
  recommendedIntervalHours: number; // 250, 500, 1000
  applicableTo?: MachineFuelType[]; // Si no se define, aplica a todos
  technicalNotes?: string;
}

export const STANDARD_FORKLIFT_CHECKLIST: BaseChecklistTemplateItem[] = [
  // ----------------------------------------------------------------------------
  // 1. SEGURIDAD Y PROTECCIONES OPERATIVAS
  // ----------------------------------------------------------------------------
  {
    id: 'SEG-01',
    section: 'SEGURIDAD',
    taskDescription: 'Verificar funcionamiento de bocina y alarma acústica de marcha atrás (retroceso)',
    recommendedIntervalHours: 250,
    technicalNotes: 'Debe sonar claro y fuerte (>85 dB a 1 metro). Obligatorio por norma de seguridad.'
  },
  {
    id: 'SEG-02',
    section: 'SEGURIDAD',
    taskDescription: 'Comprobar baliza estroboscópica / destellador y faros de trabajo delanteros y traseros',
    recommendedIntervalHours: 250,
    technicalNotes: 'Revisar ópticas sin roturas y buen anclaje antivibratorio.'
  },
  {
    id: 'SEG-03',
    section: 'SEGURIDAD',
    taskDescription: 'Inspeccionar estado y anclaje del cinturón de seguridad y sensor de presencia de operador (OPS)',
    recommendedIntervalHours: 250,
    technicalNotes: 'El retractor debe trabar al tirón brusco. El equipo debe deshabilitar tracción/hidráulica sin operador.'
  },
  {
    id: 'SEG-04',
    section: 'SEGURIDAD',
    taskDescription: 'Revisar vigencia, carga y soporte del matafuegos / extintor ABC',
    recommendedIntervalHours: 250,
    technicalNotes: 'Manómetro en zona verde, precinto y tarjeta de prueba hidráulica al día.'
  },
  {
    id: 'SEG-05',
    section: 'SEGURIDAD',
    taskDescription: 'Verificar espejo retrovisor panorámico y legibilidad de calcomanías de capacidad de carga',
    recommendedIntervalHours: 250,
    technicalNotes: 'La placa de características del fabricante y diagrama de carga deben ser legibles.'
  },
  {
    id: 'SEG-06',
    section: 'SEGURIDAD',
    taskDescription: 'Inspeccionar integridad del techo protector de cabina (Overhead Guard - FOPS)',
    recommendedIntervalHours: 500,
    technicalNotes: 'Sin deformaciones estructurales, fisuras en soldaduras ni pernos flojos.'
  },

  // ----------------------------------------------------------------------------
  // 2. SISTEMA HIDRÁULICO
  // ----------------------------------------------------------------------------
  {
    id: 'HID-01',
    section: 'HIDRAULICA',
    taskDescription: 'Verificar nivel de aceite hidráulico con mástil abajo y temperatura de trabajo',
    recommendedIntervalHours: 250,
    technicalNotes: 'Usar fluido ISO VG 46 o 68 según fabricante. Observar si presenta emulsión o quemado.'
  },
  {
    id: 'HID-02',
    section: 'HIDRAULICA',
    taskDescription: 'Inspeccionar cilindros de elevación e inclinación: fugas en vástagos, sellos y rayaduras',
    recommendedIntervalHours: 250,
    technicalNotes: 'Verificar ausencia de goteo en empaquetaduras y que los vástagos no presenten picaduras.'
  },
  {
    id: 'HID-03',
    section: 'HIDRAULICA',
    taskDescription: 'Revisar estado de mangueras de alta presión, poleas de guiado y conectores',
    recommendedIntervalHours: 250,
    technicalNotes: 'Buscar cuarteaduras en goma, roces con mástil o mallas metálicas expuestas.'
  },
  {
    id: 'HID-04',
    section: 'HIDRAULICA',
    taskDescription: 'Comprobar funcionamiento suave de válvulas de mando, palancas / joysticks de control',
    recommendedIntervalHours: 500,
    technicalNotes: 'Retorno automático a neutro sin atascamiento ni juego excesivo.'
  },
  {
    id: 'HID-05',
    section: 'HIDRAULICA',
    taskDescription: 'Reemplazo o limpieza de filtro de retorno y filtro de respiradero hidráulico',
    recommendedIntervalHours: 500,
    technicalNotes: 'En services de 500 o 1000 hs según especificación OEM.'
  },

  // ----------------------------------------------------------------------------
  // 3. MOTOR, TRANSMISIÓN Y BATERÍA (SEGÚN TIPO DE ENERGÍA)
  // ----------------------------------------------------------------------------
  // Específicos para Eléctricos
  {
    id: 'MOT-EL-01',
    section: 'MOTOR_BATERIA',
    taskDescription: 'Inspección de batería de tracción: nivel de electrolito, limpieza de cofre y sulfatación de bornes',
    recommendedIntervalHours: 250,
    applicableTo: ['ELECTRICO'],
    technicalNotes: 'Medir densidad con densímetro (óptimo 1.280 g/cm3 a 25°C). Rellenar solo con agua destilada.'
  },
  {
    id: 'MOT-EL-02',
    section: 'MOTOR_BATERIA',
    taskDescription: 'Verificar conector principal de potencia (Anderson / REMA), cables y traba de seguridad',
    recommendedIntervalHours: 250,
    applicableTo: ['ELECTRICO'],
    technicalNotes: 'Inspeccionar que los contactos de cobre no estén quemados ni arqueados por falsos contactos.'
  },
  {
    id: 'MOT-EL-03',
    section: 'MOTOR_BATERIA',
    taskDescription: 'Limpiar con aire seco contactores, controlador electrónico e inspeccionar escobillas (si aplica)',
    recommendedIntervalHours: 500,
    applicableTo: ['ELECTRICO'],
    technicalNotes: 'Revisar disipadores de calor y apriete de terminales de potencia.'
  },

  // Específicos para Combustión GLP / Diésel
  {
    id: 'MOT-CB-01',
    section: 'MOTOR_BATERIA',
    taskDescription: 'Verificar nivel de aceite de motor y estado del líquido refrigerante / radiador',
    recommendedIntervalHours: 250,
    applicableTo: ['COMBUSTION_GLP', 'DIESEL'],
    technicalNotes: 'Comprobar viscosidad, color y concentración de anticongelante/refrigerante.'
  },
  {
    id: 'MOT-CB-02',
    section: 'MOTOR_BATERIA',
    taskDescription: 'Inspeccionar y sopletear elemento filtrante de aire primario y limpiar ciclón decantador',
    recommendedIntervalHours: 250,
    applicableTo: ['COMBUSTION_GLP', 'DIESEL'],
    technicalNotes: 'Reemplazar el cartucho si presenta saturación o deformación.'
  },
  {
    id: 'MOT-CB-03',
    section: 'MOTOR_BATERIA',
    taskDescription: 'Comprobación de estanqueidad de circuito de Gas GLP (mangueras, válvula de alivio, regulador)',
    recommendedIntervalHours: 250,
    applicableTo: ['COMBUSTION_GLP'],
    technicalNotes: 'Testear fugas con solución jabonosa o detector electrónico de hidrocarburos.'
  },
  {
    id: 'MOT-CB-04',
    section: 'MOTOR_BATERIA',
    taskDescription: 'Inspeccionar trampa de agua en filtro de gasoil y purgador de combustible',
    recommendedIntervalHours: 250,
    applicableTo: ['DIESEL'],
    technicalNotes: 'Drenar agua condensada y revisar estado de conductos de retorno de inyectores.'
  },
  {
    id: 'MOT-CB-05',
    section: 'MOTOR_BATERIA',
    taskDescription: 'Tensión y estado de correas de alternador, bomba de agua y ventilador',
    recommendedIntervalHours: 250,
    applicableTo: ['COMBUSTION_GLP', 'DIESEL'],
    technicalNotes: 'Deflexión recomendada: 10 a 12 mm bajo presión con el pulgar.'
  },

  // ----------------------------------------------------------------------------
  // 4. MÁSTIL, CADENAS Y PORTAHORQUILLAS
  // ----------------------------------------------------------------------------
  {
    id: 'MAS-01',
    section: 'MASTIL_CADENAS',
    taskDescription: 'Medir elongación y desgaste de cadenas de elevación con calibre de cadenas',
    recommendedIntervalHours: 250,
    technicalNotes: 'Si la elongación supera el 2% a 3% del paso nominal, reemplazar inmediatamente el par.'
  },
  {
    id: 'MAS-02',
    section: 'MASTIL_CADENAS',
    taskDescription: 'Inspección de horquillas: fisuras en talón, paralelismo y desgaste de talonera',
    recommendedIntervalHours: 250,
    technicalNotes: 'Norma ISO 5057: Si el espesor del talón tiene desgaste > 10%, la horquilla debe descartarse.'
  },
  {
    id: 'MAS-03',
    section: 'MASTIL_CADENAS',
    taskDescription: 'Lubricación de canales de mástil, pistas de rodillos y pernos de anclaje de cadenas',
    recommendedIntervalHours: 250,
    technicalNotes: 'Utilizar grasa con bisulfuro de molibdeno (NLGI 2) y lubricante penetrante en cadenas.'
  },
  {
    id: 'MAS-04',
    section: 'MASTIL_CADENAS',
    taskDescription: 'Verificar seguros de posición de horquillas en portahorquillas y estado de desplazador lateral',
    recommendedIntervalHours: 250,
    technicalNotes: 'Comprobar juego axial del side-shifter y ausencia de fugas en cilindro desplazador.'
  },

  // ----------------------------------------------------------------------------
  // 5. FRENOS, DIRECCIÓN Y RUEDAS
  // ----------------------------------------------------------------------------
  {
    id: 'FRN-01',
    section: 'FRENOS_RUEDAS',
    taskDescription: 'Comprobar eficacia y recorrido de pedal de freno de servicio hidráulico',
    recommendedIntervalHours: 250,
    technicalNotes: 'No debe sentirse esponjoso. Verificar nivel en depósito de líquido de frenos DOT 3 / DOT 4.'
  },
  {
    id: 'FRN-02',
    section: 'FRENOS_RUEDAS',
    taskDescription: 'Verificar funcionamiento y retención del freno de estacionamiento (mano) en rampa al 15%',
    recommendedIntervalHours: 250,
    technicalNotes: 'Ajustar cable de tensión o trinquete si no retiene en 4 a 6 clics.'
  },
  {
    id: 'FRN-03',
    section: 'FRENOS_RUEDAS',
    taskDescription: 'Inspeccionar neumáticos / macizos: desgaste de banda, cortes, arrancamientos y presión (si inflables)',
    recommendedIntervalHours: 250,
    technicalNotes: 'Revisar línea 60J en cubiertas macizas. En neumáticas inflar a la presión de catálogo (8 a 10 bar).'
  },
  {
    id: 'FRN-04',
    section: 'FRENOS_RUEDAS',
    taskDescription: 'Comprobar apriete y torque de tuercas de ruedas delanteras y traseras',
    recommendedIntervalHours: 250,
    technicalNotes: 'Aplicar torquímetro según manual (ej. 150-180 Nm según diámetro de espárrago).'
  },
  {
    id: 'FRN-05',
    section: 'FRENOS_RUEDAS',
    taskDescription: 'Inspeccionar eje de dirección trasero: perno rey, muñones, rodamientos y bujes',
    recommendedIntervalHours: 500,
    technicalNotes: 'Engrasar alemites de dirección y chequear holguras laterales excesivas.'
  }
];

/**
 * Genera la lista de items de checklist inicial para una Orden de Trabajo,
 * filtrando según el tipo de motorización del autoelevador.
 */
export function generateChecklistForMachine(fuelType: MachineFuelType): Array<{
  section: ChecklistSection;
  taskDescription: string;
  status: ChecklistItemStatus;
  observation: string;
}> {
  return STANDARD_FORKLIFT_CHECKLIST
    .filter(item => !item.applicableTo || item.applicableTo.includes(fuelType))
    .map(item => ({
      section: item.section,
      taskDescription: item.taskDescription,
      status: 'OK' as ChecklistItemStatus,
      observation: ''
    }));
}
