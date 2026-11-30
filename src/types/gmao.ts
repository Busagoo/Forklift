// ==============================================================================
// GMAO / ERP PARA EMPRESAS DE SERVICIOS Y ALQUILER DE AUTOELEVADORES
// Tipos del Dominio, Enums e Interfaces Técnicas
// ==============================================================================

export type MachineFuelType = 'ELECTRICO' | 'COMBUSTION_GLP' | 'DIESEL';

export type MachineStatus = 'OPERATIVO' | 'EN_REPARACION' | 'BLOQUEADO_LOTO' | 'INACTIVO';

export type MastType = 'DUPLEX' | 'TRIPLEX' | 'CUADRUPLEX' | 'ESTANDAR';

export type WorkOrderType = 'PREVENTIVO' | 'CORRECTIVO' | 'AUXILIO';

export type WorkOrderPriority = 
  | 'BAJA' 
  | 'MEDIA' 
  | 'ALTA' 
  | 'URGENTE_MAQUINA_PARADA';

export type WorkOrderStatus = 
  | 'PENDIENTE' 
  | 'ASIGNADA' 
  | 'EN_CURSO' 
  | 'FINALIZADA' 
  | 'CANCELADA';

export type PartCategory = 
  | 'FILTRO' 
  | 'FLUIDO' 
  | 'HIDRAULICA' 
  | 'ELECTRICO' 
  | 'TRACCION'
  | 'FRENOS'
  | 'BATERIA';

export type ChecklistSection = 
  | 'SEGURIDAD' 
  | 'HIDRAULICA' 
  | 'MOTOR_BATERIA' 
  | 'MASTIL_CADENAS' 
  | 'FRENOS_RUEDAS';

export type ChecklistItemStatus = 'OK' | 'REQUIERE_ATENCION' | 'NO_APLICA';

export type UserRole = 'SUPERADMIN' | 'ADMIN' | 'COORDINADOR' | 'TECNICO' | 'OPERADOR';

export {
  type Company,
  type CompanySubscriptionPlan,
  type CompanySettings,
  type SubscriptionStatus,
  type BillingProvider,
  SAAS_PLAN_CATALOG
} from './company';

// Interfaces de Entidades
export interface Client {
  id: string;
  companyId?: string; // Tenant al que pertenece este cliente o planta
  name: string;
  cuit: string; // Tax ID (ej. CUIT / RUT / RFC)
  address: string;
  contactName: string;
  contactPhone: string;
  contactEmail: string;
  createdAt: Date;
}

export interface Machine {
  id: string;
  companyId: string;    // Tenant al que pertenece el autoelevador
  serialNumber: string;
  internalCode: string; // Código de flota (ej. AE-042, HYSTER Nº 8)
  qrCodeToken?: string; // Token único para escaneo de QR instantáneo
  brand: string;        // ej. Toyota, Hyster, Linde, Yale, Crown
  model: string;        // ej. 8FGU25, H50FT
  type: MachineFuelType;
  mastType: MastType;
  capacityKg: number;   // ej. 2500 kg
  currentHours: number; // Horómetro acumulado
  clientId: string;
  status: MachineStatus;
  client?: Client;
  maintenancePlans?: MaintenancePlan[];
}

export interface MaintenancePlan {
  id: string;
  machineId: string;
  intervalHours: number; // 250, 500, 1000, 2000
  name: string;          // ej. "Service Preventivo 250 Horas"
  description: string;
  lastServiceHours: number;
  nextDueHours: number;
  toleranceHours?: number; // margen de gracia (por defecto 30hs)
  isActive: boolean;
}

export interface MachineHourLog {
  id: string;
  machineId: string;
  recordedHours: number;
  previousHours: number;
  deltaHours: number;
  source: 'MANUAL_TECNICO' | 'TELEMETRIA_IOT' | 'ORDEN_TRABAJO' | 'AJUSTE_ADMIN';
  workOrderId?: string;
  notes?: string;
  createdAt: Date;
  registeredByUserId: string;
}

export interface Part {
  id: string;
  companyId?: string; // Tenant al que pertenece el repuesto
  sku: string;
  name: string;
  category: PartCategory;
  stockQuantity: number;
  minStockAlert: number;
  unitCost: number;
  location?: string; // Estantería / Depósito
}

export interface WorkOrderPartItem {
  id?: string;
  workOrderId?: string;
  partId: string;
  part?: Part;
  quantityUsed: number;
  unitCostAtTime?: number;
}

export interface ChecklistItemRecord {
  id?: string;
  workOrderId?: string;
  section: ChecklistSection;
  taskDescription: string;
  status: ChecklistItemStatus;
  observation?: string;
}

export interface WorkOrderPhoto {
  id: string;
  workOrderId: string;
  url: string;
  caption?: string;
  createdAt: Date;
}

export interface User {
  id: string;
  companyId?: string; // Tenant al que pertenece el usuario (null para SuperAdmin)
  name: string;
  email: string;
  role: UserRole;
  phone?: string;
  active: boolean;
  avatarUrl?: string;
  authProvider: 'CREDENTIALS' | 'GOOGLE';
  googleId?: string;
  mustChangePassword?: boolean;
  passwordChangeCount: number; // 0 = Contraseña inicial del jefe; 1 = Cambiada por el usuario (bloqueada para cambios futuros)
  passwordChangedAt?: Date;
  initialPasswordAssignedByAdmin?: string;
  lastLoginAt?: Date;
  createdAt?: Date;
  dni?: string;
  jobTitle?: string; // Puesto personalizado dentro de la empresa (ej. "Chofer Turno Noche", "Jefe de Depósito")
  invitedByUserId?: string;
}

export interface WorkOrder {
  id: string;
  companyId?: string; // Tenant al que pertenece la orden de trabajo
  otNumber: number; // Legajo autoincremental #1001, #1002
  machineId: string;
  technicianId?: string;
  type: WorkOrderType;
  priority: WorkOrderPriority;
  status: WorkOrderStatus;
  reportedIssue?: string;
  rootCause?: string;
  hoursAtService: number;
  signatureUrl?: string;
  signedByName?: string;
  signedByDni?: string;
  signedAt?: Date;
  partsUsed: WorkOrderPartItem[];
  checklistItems: ChecklistItemRecord[];
  photos?: WorkOrderPhoto[];
  machine?: Machine;
  technician?: User;
  createdAt: Date;
  startedAt?: Date;
  completedAt?: Date;
}

// DTOs para Lógica de Preventivos
export interface HorometerReadingInput {
  machineId: string;
  newHours: number;
  userId: string;
  source: 'MANUAL_TECNICO' | 'TELEMETRIA_IOT' | 'ORDEN_TRABAJO' | 'AJUSTE_ADMIN';
  workOrderId?: string;
  notes?: string;
}

export interface PreventiveAlertResult {
  machineId: string;
  machineCode: string;
  currentHours: number;
  planId: string;
  planName: string;
  intervalHours: number;
  nextDueHours: number;
  remainingHours: number;
  status: 'OPTIMO' | 'PROXIMO' | 'VENCIDO';
  alertTriggered: boolean;
  generatedWorkOrderId?: string;
  message: string;
}
