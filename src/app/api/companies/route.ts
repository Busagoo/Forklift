// ==============================================================================
// ENDPOINT API REST: /api/companies (MULTI-TENANT MANAGEMENT)
// Gestiona las empresas/clientes del sistema SaaS.
// ==============================================================================

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '../../../lib/prisma';
import { Company } from '../../../types/company';
import { guardApiRequest } from '../../../lib/security/authGuard';

export async function GET(request: NextRequest) {
  const guard = guardApiRequest(request, { allowedRoles: ['SUPERADMIN', 'ADMIN'], requireActiveSubscription: false });
  if (!guard.authorized && guard.errorResponse) return guard.errorResponse;

  try {
    const isSuperAdmin = guard.session?.role === 'SUPERADMIN';
    if (process.env.DATABASE_URL) {
      try {
        const companies = await prisma.company.findMany({
          where: isSuperAdmin ? undefined : (guard.companyId ? { id: guard.companyId } : { id: 'none' }),
          orderBy: { legalName: 'asc' },
          include: {
            _count: {
              select: {
                machines: true,
                users: true,
                checklists: true
              }
            }
          }
        });

        return NextResponse.json({
          success: true,
          count: companies.length,
          data: companies
        });
      } catch (dbErr) {
        console.warn('DB no disponible en GET /api/companies:', dbErr);
      }
    }

    return NextResponse.json({
      success: true,
      count: 0,
      data: []
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Error al obtener empresas' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const guard = guardApiRequest(request, { allowedRoles: ['SUPERADMIN', 'ADMIN'], requireActiveSubscription: false });
  if (!guard.authorized && guard.errorResponse) return guard.errorResponse;

  try {
    const body: Company = await request.json();

    if (!body.name || !body.cuit) {
      return NextResponse.json(
        { success: false, error: 'Razón Social y CUIT son obligatorios.' },
        { status: 400 }
      );
    }

    if (process.env.DATABASE_URL) {
      try {
        const created = await prisma.company.upsert({
          where: { cuit: body.cuit },
          update: {
            legalName: body.name,
            slug: body.slug || body.name.toLowerCase().replace(/[^a-z0-9]/g, '-'),
            contactEmail: body.contactEmail,
            contactPhone: body.contactPhone || null,
            address: body.address || null,
            logoUrl: body.logoUrl || null,
            active: body.active ?? true,
            plan: body.plan || 'PROFESSIONAL'
          },
          create: {
            id: body.id,
            legalName: body.name,
            cuit: body.cuit,
            slug: body.slug || body.name.toLowerCase().replace(/[^a-z0-9]/g, '-'),
            contactEmail: body.contactEmail,
            contactPhone: body.contactPhone || null,
            address: body.address || null,
            logoUrl: body.logoUrl || null,
            active: body.active ?? true,
            plan: body.plan || 'PROFESSIONAL'
          }
        });

        return NextResponse.json({
          success: true,
          data: created
        });
      } catch (dbErr: any) {
        console.warn('DB upsert company falló:', dbErr?.message);
      }
    }

    return NextResponse.json({
      success: true,
      data: body,
      message: 'Empresa guardada (Modo cliente / fallback).'
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Error al guardar empresa' },
      { status: 500 }
    );
  }
}
