// ==============================================================================
// MOTOR DE MANTENIMIENTO PREVENTIVO Y ALERTAS DE HORÓMETRO
// Algoritmo de detección temprana, umbrales y disparo automatizado de OTs
// ==============================================================================

import { 
  HorometerReadingInput, 
  PreventiveAlertResult, 
  MachineStatus, 
  WorkOrderPriority, 
  WorkOrderStatus 
} from '../types/gmao';

export interface HorometerValidationResult {
  isValid: boolean;
  errorCode?: 'ROLLBACK_DETECTED' | 'EXCESSIVE_JUMP' | 'INVALID_NUMBER';
  errorMessage?: string;
  isAnomaly: boolean;
}

/**
 * Valida la consistencia física del horómetro antes de persistir la lectura.
 * Protege contra manipulación fraudulenta, reemplazos sin asentar o errores tipográficos del técnico.
 */
export function validateHorometerReading(
  previousHours: number, 
  newHours: number, 
  maxExpectedDailyHours: number = 24
): HorometerValidationResult {
  if (isNaN(newHours) || newHours < 0) {
    return {
      isValid: false,
      errorCode: 'INVALID_NUMBER',
      errorMessage: 'El valor de horómetro ingresado no es un número válido positivo.',
      isAnomaly: true
    };
  }

  // Regla 1: Un horómetro nunca puede decrecer respecto a la última lectura confirmada
  if (newHours < previousHours) {
    return {
      isValid: false,
      errorCode: 'ROLLBACK_DETECTED',
      errorMessage: `Lectura sospechosa: El nuevo horómetro (${newHours.toFixed(1)} hs) es menor al registrado previamente (${previousHours.toFixed(1)} hs). Si hubo cambio físico de reloj horómetro, debe solicitarse intervención de taller.`,
      isAnomaly: true
    };
  }

  // Regla 2: Salto anómalo (ej: aumento mayor a 300 hs de una sola vez)
  const delta = newHours - previousHours;
  if (delta > 300) {
    return {
      isValid: true, // Se permite continuar pero marcado con bandera de anomalía para revisión
      errorCode: 'EXCESSIVE_JUMP',
      errorMessage: `Advertencia de anomalía: El salto de ${delta.toFixed(1)} hs entre lecturas excede el uso normal. Verificar ingreso manual.`,
      isAnomaly: true
    };
  }

  return { isValid: true, isAnomaly: false };
}

/**
 * Motor central de evaluación de Preventivos por Horómetro.
 * Determina si una máquina cruzó o está a menos del umbral de tolerancia (30 hs)
 * del próximo escalón de service y genera la alerta y la propuesta de OT preventiva.
 */
export class PreventiveMaintenanceEngine {
  private defaultThresholdHours: number;

  constructor(defaultThresholdHours: number = 30) {
    this.defaultThresholdHours = defaultThresholdHours;
  }

  /**
   * Evalúa la situación de un plan de mantenimiento frente a una lectura de horómetro.
   */
  public evaluatePlan(
    machine: { id: string; internalCode: string; status: MachineStatus },
    plan: {
      id: string;
      name: string;
      intervalHours: number;
      lastServiceHours: number;
      nextDueHours: number;
      toleranceHours?: number;
      isActive: boolean;
    },
    newHours: number
  ): PreventiveAlertResult {
    const threshold = plan.toleranceHours ?? this.defaultThresholdHours;
    const remainingHours = plan.nextDueHours - newHours;

    // Caso 1: VENCIDO (Bandera Roja - OVERDUE)
    if (remainingHours <= 0) {
      const overdueBy = Math.abs(remainingHours);
      return {
        machineId: machine.id,
        machineCode: machine.internalCode,
        currentHours: newHours,
        planId: plan.id,
        planName: plan.name,
        intervalHours: plan.intervalHours,
        nextDueHours: plan.nextDueHours,
        remainingHours,
        status: 'VENCIDO',
        alertTriggered: true,
        message: `ALERTA CRÍTICA (ROJA): Autoelevador ${machine.internalCode} excedió su intervalo de service (${plan.name}) por ${overdueBy.toFixed(1)} hs. Próximo límite era ${plan.nextDueHours} hs. Riesgo inminente de daño mecánico y pérdida de garantía.`
      };
    }

    // Caso 2: PRÓXIMO A VENCER (Bandera Amarilla - UPCOMING <= 30 hs)
    if (remainingHours <= threshold) {
      return {
        machineId: machine.id,
        machineCode: machine.internalCode,
        currentHours: newHours,
        planId: plan.id,
        planName: plan.name,
        intervalHours: plan.intervalHours,
        nextDueHours: plan.nextDueHours,
        remainingHours,
        status: 'PROXIMO',
        alertTriggered: true,
        message: `ALERTA PREVENTIVA (AMARILLA): Autoelevador ${machine.internalCode} está a solo ${remainingHours.toFixed(1)} hs del próximo ${plan.name} (límite: ${plan.nextDueHours} hs). Despachar insumos y coordinar parada operativa con el cliente.`
      };
    }

    // Caso 3: ÓPTIMO (En tolerancia operativa normal)
    return {
      machineId: machine.id,
      machineCode: machine.internalCode,
      currentHours: newHours,
      planId: plan.id,
      planName: plan.name,
      intervalHours: plan.intervalHours,
      nextDueHours: plan.nextDueHours,
      remainingHours,
      status: 'OPTIMO',
      alertTriggered: false,
      message: `Estado óptimo: ${machine.internalCode} restan ${remainingHours.toFixed(1)} hs para el próximo ${plan.name}.`
    };
  }

  /**
   * Procesa la lectura y decide si se debe crear una Orden de Trabajo automática.
   * Aplica idempotencia: Si ya existe una OT preventiva pendiente o en curso para ese equipo,
   * actualiza la prioridad en lugar de duplicar la orden.
   */
  public determineWorkOrderAction(
    alert: PreventiveAlertResult,
    hasExistingOpenOt: boolean
  ): {
    shouldCreateOt: boolean;
    shouldEscalatePriority: boolean;
    priority: WorkOrderPriority;
    suggestedStatus: WorkOrderStatus;
    summary: string;
  } {
    if (!alert.alertTriggered) {
      return {
        shouldCreateOt: false,
        shouldEscalatePriority: false,
        priority: 'BAJA',
        suggestedStatus: 'PENDIENTE',
        summary: 'No requiere apertura de OT.'
      };
    }

    const isOverdue = alert.status === 'VENCIDO';
    const targetPriority: WorkOrderPriority = isOverdue ? 'ALTA' : 'MEDIA';

    if (hasExistingOpenOt) {
      return {
        shouldCreateOt: false,
        shouldEscalatePriority: isOverdue, // Si ya está vencido y había una OT abierta, se escala a ALTA
        priority: targetPriority,
        suggestedStatus: 'PENDIENTE',
        summary: `Ya existe una OT abierta para este equipo. ${isOverdue ? 'Se escala prioridad a ALTA.' : 'Manteniendo seguimiento.'}`
      };
    }

    return {
      shouldCreateOt: true,
      shouldEscalatePriority: false,
      priority: targetPriority,
      suggestedStatus: 'PENDIENTE',
      summary: `Generación automática de OT Preventiva por ${alert.status === 'VENCIDO' ? 'Vencimiento' : 'Proximidad (<30 hs)'}.`
    };
  }

  /**
   * Calcula el siguiente objetivo de horómetro al cerrar exitosamente un service.
   * Ej: Si el service era de 250 hs y se hizo en 512 hs, el próximo vence en 512 + 250 = 762 hs
   * o alineado al múltiplo superior estándar según la política de flota.
   */
  public calculateNextDue(
    completedHours: number,
    intervalHours: number,
    alignToIntervalMultiplier: boolean = true
  ): number {
    if (!alignToIntervalMultiplier) {
      return completedHours + intervalHours;
    }
    // Alineación a múltiplos de fabricante (ej: 250, 500, 750, 1000...)
    const currentBucket = Math.floor(completedHours / intervalHours);
    return (currentBucket + 1) * intervalHours;
  }
}

/**
 * Ejemplo de orquestación completa con Prisma Client (o Mock en tests).
 * Esta función es la que llama el Controller o Server Action en Next.js.
 */
export async function processHorometerReadingTransaction(
  prisma: any,
  input: HorometerReadingInput
): Promise<{
  success: boolean;
  machine: any;
  alerts: PreventiveAlertResult[];
  createdWorkOrders: any[];
  validation: HorometerValidationResult;
}> {
  const engine = new PreventiveMaintenanceEngine(30);

  // 1. Obtener máquina y sus planes activos
  const machine = await prisma.machine.findUnique({
    where: { id: input.machineId },
    include: {
      maintenancePlans: { where: { isActive: true } },
      workOrders: {
        where: {
          status: { in: ['PENDIENTE', 'ASIGNADA', 'EN_CURSO'] },
          type: 'PREVENTIVO'
        }
      }
    }
  });

  if (!machine) {
    throw new Error(`Máquina con ID ${input.machineId} no encontrada.`);
  }

  // 2. Validar coherencia del horómetro
  const validation = validateHorometerReading(machine.currentHours, input.newHours);
  if (!validation.isValid) {
    throw new Error(validation.errorMessage);
  }

  const deltaHours = input.newHours - machine.currentHours;
  const alerts: PreventiveAlertResult[] = [];
  const createdWorkOrders: any[] = [];

  // 3. Ejecutar transacción atómica en Base de Datos
  return await prisma.$transaction(async (tx: any) => {
    // 3.1 Registrar log de auditoría
    await tx.machineHourLog.create({
      data: {
        machineId: machine.id,
        recordedHours: input.newHours,
        previousHours: machine.currentHours,
        deltaHours,
        source: input.source,
        workOrderId: input.workOrderId,
        notes: input.notes,
        registeredByUserId: input.userId
      }
    });

    // 3.2 Actualizar horómetro en la máquina
    const updatedMachine = await tx.machine.update({
      where: { id: machine.id },
      data: { 
        currentHours: input.newHours,
        updatedAt: new Date()
      }
    });

    // 3.3 Evaluar planes de mantenimiento
    const hasOpenOt = machine.workOrders.length > 0;

    for (const plan of machine.maintenancePlans) {
      const alert = engine.evaluatePlan(machine, plan, input.newHours);
      alerts.push(alert);

      const decision = engine.determineWorkOrderAction(alert, hasOpenOt);

      if (decision.shouldCreateOt) {
        const newOt = await tx.workOrder.create({
          data: {
            machineId: machine.id,
            type: 'PREVENTIVO',
            priority: decision.priority,
            status: decision.suggestedStatus,
            reportedIssue: `Mantenimiento Preventivo Programado - ${plan.name}. Horómetro: ${input.newHours.toFixed(1)} hs (Objetivo: ${plan.nextDueHours} hs)`,
            hoursAtService: input.newHours
          }
        });
        alert.generatedWorkOrderId = newOt.id;
        createdWorkOrders.push(newOt);
      } else if (decision.shouldEscalatePriority && hasOpenOt) {
        // Escalar la prioridad de la OT abierta existente a ALTA
        await tx.workOrder.update({
          where: { id: machine.workOrders[0].id },
          data: { priority: 'ALTA' }
        });
      }
    }

    return {
      success: true,
      machine: updatedMachine,
      alerts,
      createdWorkOrders,
      validation
    };
  });
}
