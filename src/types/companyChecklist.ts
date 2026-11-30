// ==============================================================================
// TIPOS PARA EL CHECKLIST REAL DE LA EMPRESA (23 PUNTOS SEGÚN CHECK.XLS)
// ==============================================================================

import { ShiftType } from '../data/companyChecklistMaster';

export interface CompanyChecklistItemAnswer {
  itemId: number;
  code: string;
  title: string;
  selectedValue: string;
  isConforme: boolean;
  isCriticalFault: boolean;
  photoUrl?: string;    // Foto de evidencia fotográfica tomada con la cámara
  observation?: string;
}

export interface CompanyShiftChecklistSubmission {
  id: string;
  companyId?: string; // Tenant al que pertenece esta planilla de turno
  clientName: string;
  machineId: string;
  machineCode: string; // ej. "HYSTER Nº 8"
  date: string; // "YYYY-MM-DD" o "DD/MM/YYYY"
  shift: '06 A 14' | '14 A 22' | '22 A 06' | '04 A 14';
  operatorName: string; // ej. "NORIEGA", "LAYES", "ZARATE"
  operatorDni?: string;
  operatorCredentialNumber?: string;
  initialHours: number; // Horómetro Inicial
  finalHours: number;   // Horómetro Final
  hoursWorked: number;  // Delta = Final - Inicial
  fuelAddedLiters?: number;
  items: CompanyChecklistItemAnswer[];
  hasCriticalFaults: boolean;
  criticalFaultsSummary?: string[];
  observations: string; // ej. "Carro desplazador no funciona"
  signatureDataUrl?: string;
  clarificationName: string;
  submittedAt: Date;
  generatedWorkOrderId?: string;
}
