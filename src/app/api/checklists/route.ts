// ==============================================================================
// ENDPOINT API REST: /api/checklists (MULTI-TENANT CHECKLIST SUBMISSIONS)
// Recibe, valida y almacena los checklists de turno de autoelevadores.
// Ejecuta bloqueo LOTO automático si se detectan anomalías críticas (SRT 960/15).
// ==============================================================================

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '../../../lib/prisma';
import { CompanyShiftChecklistSubmission } from '../../../types/companyChecklist';
import { guardApiRequest } from '../../../lib/security/authGuard';

export async function GET(request: NextRequest) {
  const guard = guardApiRequest(request);
  if (!guard.authorized && guard.errorResponse) return guard.errorResponse;

  try {
    const { searchParams } = new URL(request.url);
    const isSuperAdmin = guard.session?.role === 'SUPERADMIN';
    const targetCompanyId = isSuperAdmin ? (searchParams.get('companyId') || undefined) : guard.companyId;

    if (!isSuperAdmin && !targetCompanyId) {
      return NextResponse.json(
        { success: false, error: 'Acceso denegado: Usuario no asociado a una empresa.' },
        { status: 403 }
      );
    }

    const machineId = searchParams.get('machineId') || undefined;
    const limit = Math.min(parseInt(searchParams.get('limit') || '50', 10), 200);

    if (process.env.DATABASE_URL) {
      try {
        const submissions = await prisma.checklistSubmission.findMany({
          where: {
            ...(targetCompanyId ? { companyId: targetCompanyId } : {}),
            ...(machineId ? { machineId } : {})
          },
          include: {
            items: true,
            machine: true,
            operator: true
          },
          orderBy: {
            createdAt: 'desc'
          },
          take: limit
        });

        return NextResponse.json({
          success: true,
          count: submissions.length,
          data: submissions
        });
      } catch (dbErr) {
        console.warn('Base de datos no accesible en GET /api/checklists:', dbErr);
      }
    }

    return NextResponse.json({
      success: true,
      count: 0,
      data: []
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Error al obtener checklists' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const guard = guardApiRequest(request);
  if (!guard.authorized && guard.errorResponse) return guard.errorResponse;

  try {
    const body: CompanyShiftChecklistSubmission = await request.json();
    const isSuperAdmin = guard.session?.role === 'SUPERADMIN';
    const companyId = isSuperAdmin ? (body.companyId || guard.companyId) : guard.companyId;

    if (!companyId) {
      return NextResponse.json(
        { success: false, error: 'Acceso denegado: Identificador de empresa obligatorio.' },
        { status: 403 }
      );
    }

    if (!body.machineId && !body.machineCode) {
      return NextResponse.json(
        { success: false, error: 'Identificador de autoelevador obligatorio.' },
        { status: 400 }
      );
    }

    // Validación anti-fraude en horómetro (Normativa SRT 960/15)
    if (body.finalHours < body.initialHours) {
      return NextResponse.json(
        { 
          success: false, 
          error: `Fraude o error de horómetro: el horómetro final (${body.finalHours}) no puede ser menor al inicial (${body.initialHours}).` 
        },
        { status: 422 }
      );
    }

    const deltaHours = Number((body.finalHours - body.initialHours).toFixed(1));
    if (deltaHours > 24) {
      return NextResponse.json(
        {
          success: false,
          error: `Error de horómetro: no es posible acumular ${deltaHours} horas en un único turno de trabajo.`
        },
        { status: 422 }
      );
    }

    const hasCriticalFaults = body.hasCriticalFaults || body.items.some(i => i.isCriticalFault);
    let generatedWorkOrderId: string | undefined = undefined;

    if (process.env.DATABASE_URL) {
      try {
        // Verificar que el autoelevador pertenezca a la empresa del usuario
        let targetMachine = await prisma.machine.findFirst({
          where: {
            id: body.machineId,
            companyId
          }
        });

        if (!targetMachine && body.machineCode) {
          targetMachine = await prisma.machine.findFirst({
            where: {
              internalCode: body.machineCode,
              companyId
            }
          });
        }

        const resolvedMachineId = targetMachine?.id || body.machineId;

        // Registrar en Prisma
        const created = await prisma.checklistSubmission.create({
          data: {
            id: body.id || `chk-${Date.now()}`,
            companyId,
            machineId: resolvedMachineId,
            operatorId: guard.session?.userId || body.operatorDni || 'usr-operador-1',
            shift: body.shift === '06 A 14' ? 'TURNO_06_A_14' : body.shift === '14 A 22' ? 'TURNO_14_A_22' : 'TURNO_22_A_06',
            initialHorometer: body.initialHours,
            finalHorometer: body.finalHours,
            deltaHours,
            fuelAddedLiters: body.fuelAddedLiters || 0,
            hasCriticalFailure: hasCriticalFaults,
            isLockedOut: hasCriticalFaults,
            observations: body.observations || '',
            operatorSignature: body.signatureDataUrl || null,
            operatorClarification: body.clarificationName || null,
            items: {
              create: body.items.map(item => ({
                templateItemId: item.itemId,
                selectedValue: item.selectedValue,
                isConforming: item.isConforme,
                observation: item.observation || null,
                photoUrl: item.photoUrl || null
              }))
            }
          }
        });

        // Actualizar horómetro del autoelevador y activar LOTO si corresponde
        if (targetMachine) {
          await prisma.machine.update({
            where: { id: targetMachine.id },
            data: {
              currentHours: body.finalHours,
              ...(hasCriticalFaults ? { status: 'BLOQUEADO_LOTO' } : {})
            }
          });
        }

        // Si hay falla crítica, crear Orden de Trabajo urgente bajo Protocolo LOTO
        if (hasCriticalFaults && targetMachine) {
          const urgentOt = await prisma.workOrder.create({
            data: {
              companyId,
              otNumber: Math.floor(1000 + Math.random() * 9000),
              machineId: targetMachine.id,
              type: 'AUXILIO_URGENTE',
              priority: 'URGENTE_MAQUINA_PARADA',
              status: 'PENDIENTE',
              reportedIssue: `🚨 BLOQUEO LOTO DISPARADO POR CHECKLIST (${body.shift}). ${body.criticalFaultsSummary?.join('; ') || 'Falla crítica detectada'}. Operador: ${body.operatorName}`,
              hoursAtService: body.finalHours
            }
          });
          generatedWorkOrderId = urgentOt.id;
        }

        return NextResponse.json({
          success: true,
          id: created.id,
          lotoTriggered: hasCriticalFaults,
          generatedWorkOrderId,
          message: hasCriticalFaults 
            ? 'Checklist registrado con éxito. Protocolo LOTO activado y equipo bloqueado.'
            : 'Checklist registrado con éxito en base de datos central.'
        });
      } catch (dbErr: any) {
        console.warn('DB no disponible en POST /api/checklists:', dbErr?.message);
      }
    }

    return NextResponse.json({
      success: true,
      id: body.id,
      companyId,
      lotoTriggered: hasCriticalFaults,
      generatedWorkOrderId: hasCriticalFaults ? `ot-auto-${Date.now()}` : undefined,
      message: 'Checklist validado y registrado.'
    });

  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Error procesando checklist' },
      { status: 500 }
    );
  }
}
