// ==============================================================================
// MODELO DE TENANT / EMPRESA PARA SISTEMA SAAS MULTI-EMPRESA
// Permite que múltiples empresas paguen su suscripción y administren su equipo.
// ==============================================================================

export type CompanySubscriptionPlan = 'STARTER' | 'PROFESSIONAL' | 'ENTERPRISE';

export type SubscriptionStatus =
  | 'UNPAID'
  | 'TRIALING'
  | 'ACTIVE'
  | 'PAST_DUE'
  | 'CANCELED';

export type BillingProvider = 'MERCADOPAGO' | 'STRIPE' | 'MANUAL_TRANSFER';

export interface PlanSpecification {
  id: CompanySubscriptionPlan;
  name: string;
  tagline: string;
  priceArsMonthly: number;
  regularPriceArsMonthly?: number;
  priceUsdMonthly: number;
  maxMachines: number;
  maxUsers: number;
  features: string[];
  highlighted?: boolean;
}

export const STAFF_TRAINING_ADDON_ARS = 99900;

export const SAAS_PLAN_CATALOG: Record<CompanySubscriptionPlan, PlanSpecification> = {
  STARTER: {
    id: 'STARTER',
    name: 'Plan PyME / Flota Inicial',
    tagline: 'Ideal para depósitos de hasta 5 autoelevadores',
    priceArsMonthly: 109900,
    regularPriceArsMonthly: 149900,
    priceUsdMonthly: 99,
    maxMachines: 5,
    maxUsers: 12,
    features: [
      'Hasta 5 autoelevadores con sticker QR',
      'Hasta 12 empleados (Operadores + Supervisores)',
      'Planilla 23 Puntos + Res. SRT 960/15',
      'Modo Offline PWA sin señal en galpón',
      'Exportación a Excel y Actas PDF'
    ]
  },
  PROFESSIONAL: {
    id: 'PROFESSIONAL',
    name: 'Plan Planta Industrial',
    tagline: 'El más elegido para centros logísticos y turnos rotativos',
    priceArsMonthly: 149900,
    regularPriceArsMonthly: 199900,
    priceUsdMonthly: 149,
    maxMachines: 25,
    maxUsers: 60,
    highlighted: true,
    features: [
      'Hasta 25 autoelevadores en múltiples naves',
      'Hasta 60 empleados con gestión de puestos',
      'Bloqueo LOTO automático + Alertas a Taller',
      'Fotos de evidencia con compresión inteligente',
      'Control preventivo por horómetro 250/500/1000 hs'
    ]
  },
  ENTERPRISE: {
    id: 'ENTERPRISE',
    name: 'Plan Corporativo Multi-Planta',
    tagline: 'Flotas extensas, múltiples sedes y auditoría prioritaria',
    priceArsMonthly: 239900,
    regularPriceArsMonthly: 649900,
    priceUsdMonthly: 239,
    maxMachines: 999,
    maxUsers: 999,
    features: [
      'Autoelevadores y empleados ilimitados',
      'Múltiples sedes / plantas bajo una misma cuenta',
      'Registro de auditoría e historial legal extendido',
      'Acceso dedicado por Google Workspace SSO',
      'Soporte técnico prioritario y onboarding asistido'
    ]
  }
};

export interface CompanySettings {
  shiftPattern: 'THREE_SHIFTS' | 'TWO_SHIFTS' | 'CUSTOM';
  alertEmails: string[];
  lotoAutoTrigger: boolean;
  allowOfflineSync: boolean;
  requireSupervisorSignature: boolean;
  dailyHoursLimitWarning?: number; // ej. 18 hs
}

export interface Company {
  id: string;
  name: string;               // Razón Social: ej. "Transportes Andreani S.A."
  cuit: string;               // CUIT fiscal: ej. "30-65432109-8"
  slug: string;               // Identificador amigable: ej. "andreani", "quilmes"
  address?: string;           // Dirección de planta o base operativa
  contactEmail: string;       // Email corporativo del responsable
  contactPhone?: string;      // Teléfono de planta
  logoUrl?: string;           // Logo de la empresa
  plan: CompanySubscriptionPlan;
  subscriptionStatus: SubscriptionStatus;
  billingProvider?: BillingProvider;
  billingMode?: 'ONE_TIME' | 'AUTO_RECURRING';
  mpPreapprovalId?: string;
  subscriptionExpiresAt?: Date;
  maxMachines?: number;
  maxUsers?: number;
  ownerUserId?: string;
  active: boolean;
  settings: CompanySettings;
  createdAt: Date;
}
