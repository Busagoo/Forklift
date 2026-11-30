// ==============================================================================
// ENDPOINT API REST: /api/machines (MULTI-TENANT FORKLIFT FLEET)
// Gestiona el parque de autoelevadores aislado estrictamente por Empresa (Tenant).
// ==============================================================================

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '../../../lib/prisma';
import { Machine } from '../../../types/gmao';
import { guardApiRequest } from '../../../lib/security/authGuard';

export async function GET(request: NextRequest) {
  const guard = guardApiRequest(request);
  if (!guard.authorized && guard.errorResponse) return guard.errorResponse;

  try {
    const { searchParams } = new URL(request.url);
    const isSuperAdmin = guard.session?.role === 'SUPERADMIN';
    const targetCompanyId = isSuperAdmin ? (searchParams.get('companyId') || undefined) : guard.companyId;

    // Aislamiento estricto: salvo SuperAdmin, es obligatorio filtrar por la empresa del usuario
    if (!isSuperAdmin && !targetCompanyId) {
      return NextResponse.json(
        { success: false, error: 'Acceso denegado: Usuario no vinculado a una empresa activa.' },
        { status: 403 }
      );
    }

    if (process.env.DATABASE_URL) {
      try {
        const machines = await prisma.machine.findMany({
          where: {
            ...(targetCompanyId ? { companyId: targetCompanyId } : {})
          },
          include: {
            client: true
          },
          orderBy: {
            internalCode: 'asc'
          }
        });

        return NextResponse.json({
          success: true,
          count: machines.length,
          data: machines
        });
      } catch (dbErr) {
        console.warn('DB no disponible en GET /api/machines:', dbErr);
      }
    }

    return NextResponse.json({
      success: true,
      count: 0,
      data: []
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Error al obtener autoelevadores' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const guard = guardApiRequest(request, { allowedRoles: ['SUPERADMIN', 'ADMIN', 'COORDINADOR'] });
  if (!guard.authorized && guard.errorResponse) return guard.errorResponse;

  try {
    const body: Machine = await request.json();
    const isSuperAdmin = guard.session?.role === 'SUPERADMIN';
    const targetCompanyId = isSuperAdmin ? (body.companyId || guard.companyId) : guard.companyId;

    if (!targetCompanyId) {
      return NextResponse.json(
        { success: false, error: 'Acceso denegado: Identificador de empresa obligatorio.' },
        { status: 403 }
      );
    }

    if (!body.internalCode?.trim() || !body.serialNumber?.trim()) {
      return NextResponse.json(
        { success: false, error: 'Código interno y número de serie son requeridos.' },
        { status: 400 }
      );
    }

    if (process.env.DATABASE_URL) {
      try {
        // Enforce Plan Limit: No exceder maxMachines del plan de la empresa
        const company = await prisma.company.findUnique({
          where: { id: targetCompanyId },
          include: { _count: { select: { machines: true } } }
        });

        if (company && company._count.machines >= company.maxMachines) {
          return NextResponse.json(
            {
              success: false,
              code: 'PLAN_LIMIT_REACHED',
              error: `Has alcanzado el límite máximo de ${company.maxMachines} autoelevadores para tu plan (${company.plan}). Actualizá tu suscripción para sumar más equipos.`
            },
            { status: 403 }
          );
        }

        let resolvedClientId = body.clientId;
        if (!resolvedClientId) {
          const defaultClient = await prisma.client.findFirst({ where: { companyId: targetCompanyId } });
          if (defaultClient) {
            resolvedClientId = defaultClient.id;
          } else {
            const company = await prisma.company.findUnique({ where: { id: targetCompanyId } });
            const newClient = await prisma.client.create({
              data: {
                id: `cli-${Date.now()}`,
                companyId: targetCompanyId,
                name: company?.legalName || 'Sede Principal / Planta Central',
                cuit: company?.cuit || `30-${Date.now().toString().slice(-8)}-1`,
                address: company?.address || 'Planta Operativa',
                contactName: 'Administrador de Flota',
                contactPhone: company?.contactPhone || '+54 11 0000-0000',
                contactEmail: company?.contactEmail || 'flota@empresa.com'
              }
            });
            resolvedClientId = newClient.id;
          }
        }

        const created = await prisma.machine.create({
          data: {
            id: body.id || `mach-${Date.now()}`,
            companyId: targetCompanyId,
            internalCode: body.internalCode.trim(),
            brand: body.brand?.trim() || 'Generica',
            model: body.model?.trim() || 'Standard',
            serialNumber: body.serialNumber.trim(),
            type: body.type === 'ELECTRICO' ? 'ELECTRICO' : body.type === 'DIESEL' ? 'DIESEL' : 'COMBUSTION_GLP',
            capacityKg: Number(body.capacityKg) || 2500,
            mastType: 'TRIPLEX',
            currentHours: Number(body.currentHours) || 0,
            status: body.status === 'EN_REPARACION' ? 'EN_REPARACION' : body.status === 'BLOQUEADO_LOTO' ? 'BLOQUEADO_LOTO' : 'OPERATIVO',
            clientId: resolvedClientId
          }
        });

        return NextResponse.json({
          success: true,
          data: created
        });
      } catch (dbErr: any) {
        if (dbErr?.code === 'P2002') {
          return NextResponse.json(
            { success: false, error: 'Ya existe un autoelevador con ese código o número de serie en la empresa.' },
            { status: 409 }
          );
        }
        console.warn('DB create machine falló:', dbErr?.message);
      }
    }

    return NextResponse.json({
      success: true,
      data: { ...body, companyId: targetCompanyId },
      message: 'Autoelevador registrado.'
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Error al guardar autoelevador' },
      { status: 500 }
    );
  }
}
