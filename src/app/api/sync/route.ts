// ==============================================================================
// ENDPOINT API REST: /api/sync (BATCH OFFLINE SYNCHRONIZATION)
// Recibe un lote de checklists y fotos encolados en IndexedDB cuando el operario
// sale de zonas sin señal y se reconecta a la red de la planta.
// Enforce estricto de Tenant Isolation y Protocolo LOTO.
// ==============================================================================

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '../../../lib/prisma';
import { CompanyShiftChecklistSubmission } from '../../../types/companyChecklist';
import { guardApiRequest } from '../../../lib/security/authGuard';

export async function POST(request: NextRequest) {
  const guard = guardApiRequest(request);
  if (!guard.authorized && guard.errorResponse) return guard.errorResponse;

  try {
    const { items }: { items: CompanyShiftChecklistSubmission[] } = await request.json();

    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Se requiere una lista de elementos para sincronizar.' },
        { status: 400 }
      );
    }

    const isSuperAdmin = guard.session?.role === 'SUPERADMIN';
    const enforcedCompanyId = guard.companyId;

    if (!isSuperAdmin && !enforcedCompanyId) {
      return NextResponse.json(
        { success: false, error: 'Acceso denegado: Usuario no asociado a una empresa.' },
        { status: 403 }
      );
    }

    let syncedCount = 0;
    let lotoTriggers = 0;
    const errors: string[] = [];

    for (const item of items) {
      try {
        const itemCompanyId = isSuperAdmin ? (item.companyId || enforcedCompanyId) : enforcedCompanyId;
        if (!itemCompanyId) {
          errors.push(`Item ${item.id}: Empresa no válida.`);
          continue;
        }

        // Anti-fraude horómetro
        if (item.finalHours < item.initialHours) {
          errors.push(`Item ${item.id}: Horómetro final (${item.finalHours}) menor al inicial (${item.initialHours}).`);
          continue;
        }

        const delta = Number((item.finalHours - item.initialHours).toFixed(1));
        if (delta > 24) {
          errors.push(`Item ${item.id}: Delta de horas excesivo (${delta} hs).`);
          continue;
        }

        const hasCritical = item.hasCriticalFaults || item.items.some(i => i.isCriticalFault);
        if (hasCritical) {
          lotoTriggers++;
        }

        if (process.env.DATABASE_URL) {
          try {
            await prisma.checklistSubmission.create({
              data: {
                id: item.id || `sync-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
                companyId: itemCompanyId,
                machineId: item.machineId,
                operatorId: guard.session?.userId || item.operatorDni || 'usr-operador-1',
                shift: item.shift === '06 A 14' ? 'TURNO_06_A_14' : item.shift === '14 A 22' ? 'TURNO_14_A_22' : 'TURNO_22_A_06',
                initialHorometer: item.initialHours,
                finalHorometer: item.finalHours,
                deltaHours: delta,
                fuelAddedLiters: item.fuelAddedLiters || 0,
                hasCriticalFailure: hasCritical,
                isLockedOut: hasCritical,
                observations: item.observations || '',
                operatorSignature: item.signatureDataUrl || null,
                operatorClarification: item.clarificationName || null
              }
            });

            await prisma.machine.updateMany({
              where: {
                id: item.machineId,
                companyId: itemCompanyId
              },
              data: {
                currentHours: item.finalHours,
                ...(hasCritical ? { status: 'BLOQUEADO_LOTO' } : {})
              }
            });
          } catch (itemDbErr: any) {
            console.warn(`Error en DB al procesar item ${item.id}:`, itemDbErr?.message);
          }
        }

        syncedCount++;
      } catch (err: any) {
        errors.push(`Item ${item.id}: ${err?.message || 'Error desconocido'}`);
      }
    }

    return NextResponse.json({
      success: true,
      syncedCount,
      totalReceived: items.length,
      lotoTriggers,
      errors: errors.length > 0 ? errors : undefined,
      syncedAt: new Date().toISOString()
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Error en endpoint de sincronización' },
      { status: 500 }
    );
  }
}
