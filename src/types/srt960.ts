// ==============================================================================
// NORMATIVA ARGENTINA: RESOLUCIÓN SRT 960/2015 & IRAM 8411 / 8412-1
// Tipos de datos, Enums y Estructuras para Cumplimiento Diario de Autoelevadores
// ==============================================================================

export type CheckSeverity = 'CRITICAL_STOP_OPERATION' | 'HIGH' | 'MEDIUM' | 'LOW';

export type CheckResultStatus = 'CONFORME' | 'NO_CONFORME' | 'NO_APLICA';

export type EngineOperationMode = 'ENGINE_OFF' | 'ENGINE_RUNNING';

export type SrtStage = 
  | 'STAGE_1_OPERATOR_AUTH' 
  | 'STAGE_2_PRE_OP_CHECK' 
  | 'STAGE_3_OPERATIONAL_RULES' 
  | 'STAGE_4_SHIFT_END';

// ------------------------------------------------------------------------------
// ETAPA 1: AUTORIZACIÓN DEL OPERADOR (Res. SRT 960/15 Art. 6, 7, 8-10)
// ------------------------------------------------------------------------------

export interface OperatorCredential {
  operatorName: string;
  operatorDni: string;
  photoUrl: string;
  issueDate: string;
  expirationDate: string; // Vigencia de habilitación interna
  equipmentTypesAllowed: string[]; // ['CLASE 1: Eléctrico Contrapesado', 'CLASE 4: Combustión GLP', 'CLASE 5: Diésel']
  medicalClearanceDate: string; // Apto psicofísico anual (Art. 7)
  medicalClearanceValid: boolean;
  trainingLastDate: string; // Capacitación anual (Art. 8-10)
  trainingValid: boolean;
  employerCuit: string;
  employerName: string;
}

export interface PpeComplianceState {
  calzadoSeguridad: boolean;
  chalecoReflectivo: boolean;
  proteccionAuditiva: boolean;
  cascoSeguridad: boolean;
}

// ------------------------------------------------------------------------------
// ETAPA 2: CHECKLIST PRE-OPERACIONAL (Res. SRT 960/15 Art. 16-18)
// ------------------------------------------------------------------------------

export type PreOpCategory = 
  | 'STRUCTURAL_AND_PASSIVE_SAFETY' 
  | 'FLUIDS_AND_POWER_SOURCE' 
  | 'OPERATING_CONTROLS_AND_SYSTEMS';

export interface PreOpCheckItem {
  id: string;
  category: PreOpCategory;
  mode: EngineOperationMode;
  item: string;
  condition: string;
  criticality: CheckSeverity;
  status: CheckResultStatus;
  observation?: string;
  photoUrl?: string;
}

// ------------------------------------------------------------------------------
// ETAPA 3: NORMAS OPERATIVAS Y PROHIBICIONES (Res. SRT 960/15 Art. 11-15)
// ------------------------------------------------------------------------------

export interface OperationalRule {
  id: string;
  type: 'PROHIBITION' | 'CIRCULATION_STANDARD';
  title: string;
  description: string;
  penaltyOrAction: string;
  normativeRef: string;
  acknowledged?: boolean;
}

// ------------------------------------------------------------------------------
// ETAPA 4: CIERRE DE TURNO Y ESTACIONAMIENTO (Res. SRT 960/15 Art. 19)
// ------------------------------------------------------------------------------

export interface ShiftEndProcedure {
  actionId: string;
  requirement: string;
  completed: boolean;
}

export interface DailyComplianceRecord {
  id: string;
  date: string;
  machineId: string;
  machineCode: string;
  operatorDni: string;
  operatorName: string;
  shift: 'MANANA' | 'TARDE' | 'NOCHE';
  initialHorometer: number;
  finalHorometer?: number;
  
  stage1Passed: boolean;
  stage2Passed: boolean;
  stage3Acknowledged: boolean;
  stage4Completed: boolean;

  lockoutTagoutTriggered: boolean;
  lotoReason?: string;
  lotoTagNumber?: string;
  lotoCreatedAt?: string;

  operatorSignatureUrl?: string;
  supervisorSignatureUrl?: string;
  createdAt: string;
}

// ------------------------------------------------------------------------------
// POLÍTICA LOTO (LOCKOUT / TAGOUT - FUERA DE SERVICIO)
// ------------------------------------------------------------------------------

export interface LockoutTagoutState {
  isLockedOut: boolean;
  tagNumber: string;
  reason: string;
  triggeredByCheckId: string;
  timestamp: string;
  operatorName: string;
  machineCode: string;
  stepsCompleted: {
    stopEquipmentImmediately: boolean;
    applyOutOfServiceTag: boolean;
    removeKeyAndDepositSafety: boolean;
    logMaintenanceTicket: boolean;
    preventStartupUntilRelease: boolean;
  };
}
