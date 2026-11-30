// ==============================================================================
// POST /api/users/sync
// Guarda o actualiza un empleado en Supabase para que pueda iniciar sesión desde
// cualquier dispositivo heredando el plan activo de su empresa.
// Protegido con RBAC estricto, aislamiento multi-tenant y protección de contraseñas.
// ==============================================================================

import { NextRequest, NextResponse } from 'next/server';
import { guardApiRequest } from '../../../../lib/security/authGuard';
import { hashPasswordSha256, supabaseRest } from '../../../../lib/supabaseRest';

function toPrismaRole(role?: string): string {
  switch (role) {
    case 'SUPERADMIN':
      return 'SUPERADMIN';
    case 'ADMIN':
      return 'ADMIN';
    case 'COORDINADOR':
    case 'COORDINADOR_TALLER':
      return 'COORDINADOR_TALLER';
    case 'TECNICO':
    case 'TECNICO_MECANICO':
      return 'TECNICO_MECANICO';
    default:
      return 'OPERADOR_PLANTA';
  }
}

export async function POST(request: NextRequest) {
  const guard = guardApiRequest(request, {
    allowedRoles: ['SUPERADMIN', 'ADMIN'],
    requireActiveSubscription: true
  });
  if (!guard.authorized && guard.errorResponse) return guard.errorResponse;

  try {
    const body: any = await request.json();
    const u = body?.user;
    const comp = body?.company;

    if (!u?.email || !u?.name) {
      return NextResponse.json(
        { success: false, error: 'Nombre y correo del empleado son obligatorios.' },
        { status: 400 }
      );
    }

    const isSuperAdmin = guard.session?.role === 'SUPERADMIN';
    const callerCompanyId = guard.companyId;

    // Validación estricta multi-tenant y control de elevación de privilegios
    if (!isSuperAdmin) {
      if (u.role === 'SUPERADMIN') {
        return NextResponse.json(
          { success: false, error: 'No autorizado para asignar rol SuperAdmin.' },
          { status: 403 }
        );
      }
      if (!callerCompanyId) {
        return NextResponse.json(
          { success: false, error: 'Empresa no identificada para el administrador actual.' },
          { status: 403 }
        );
      }
      u.companyId = callerCompanyId;
      if (comp) comp.id = callerCompanyId;
    }

    const cleanEmail = String(u.email).trim().toLowerCase();
    const nowIso = new Date().toISOString();

    if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
      // Asegurar que la empresa exista en Supabase si se envió y el llamador está autorizado
      if (comp?.id && comp?.name) {
        const targetCompId = isSuperAdmin ? comp.id : callerCompanyId;
        const safeSlug =
          comp.slug ||
          String(comp.name)
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/(^-|-$)/g, '') +
            '-' +
            String(targetCompId).slice(-4);
        const safeCuit = comp.cuit?.trim() || `30-${String(Date.now()).slice(-8)}-9`;

        await supabaseRest('Company?on_conflict=id', {
          method: 'POST',
          headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
          body: JSON.stringify({
            id: targetCompId,
            legalName: comp.name,
            cuit: safeCuit,
            slug: safeSlug,
            contactEmail: comp.contactEmail || cleanEmail,
            plan: comp.plan || 'PROFESSIONAL',
            subscriptionStatus: comp.subscriptionStatus || 'ACTIVE',
            billingProvider: comp.billingProvider || 'MERCADOPAGO',
            maxMachines: comp.maxMachines || 25,
            maxUsers: comp.maxUsers || 60,
            active: true,
            alertEmails: comp.contactEmail ? [comp.contactEmail] : [],
            createdAt: nowIso,
            updatedAt: nowIso
          })
        });
      }

      const existingRes = await supabaseRest(
        `User?email=eq.${encodeURIComponent(cleanEmail)}&select=id,companyId,role,passwordHash`
      );
      const existing = Array.isArray(existingRes?.data) ? existingRes.data[0] : null;

      if (existing) {
        // Validar que el administrador solo pueda modificar empleados de su propia empresa
        if (!isSuperAdmin && existing.companyId && existing.companyId !== callerCompanyId) {
          return NextResponse.json(
            { success: false, error: 'No autorizado para modificar usuarios pertenecientes a otra empresa.' },
            { status: 403 }
          );
        }

        // SEGURIDAD CRÍTICA (P0): Bajo ninguna circunstancia se permite que una sincronización
        // sobrescriba la contraseña de un usuario que ya existe.
        await supabaseRest(`User?id=eq.${encodeURIComponent(existing.id)}`, {
          method: 'PATCH',
          body: JSON.stringify({
            name: String(u.name).trim(),
            companyId: isSuperAdmin ? (u.companyId || comp?.id || existing.companyId) : callerCompanyId,
            role: isSuperAdmin ? toPrismaRole(u.role) : (u.role === 'SUPERADMIN' ? existing.role : toPrismaRole(u.role)),
            jobTitle: u.jobTitle || null,
            dni: u.dni || null,
            phone: u.phone || null,
            active: u.active !== false,
            updatedAt: nowIso
          })
        });
        return NextResponse.json({ success: true, userId: existing.id });
      }

      // Creación de nuevo usuario: hash seguro inicial
      const pwHash = u.initialPasswordAssignedByAdmin
        ? await hashPasswordSha256(String(u.initialPasswordAssignedByAdmin))
        : await hashPasswordSha256('Operador2026!');

      const newId = u.id || `usr-${Date.now()}`;
      const insertRes = await supabaseRest('User', {
        method: 'POST',
        body: JSON.stringify({
          id: newId,
          email: cleanEmail,
          companyId: isSuperAdmin ? (u.companyId || comp?.id || null) : callerCompanyId,
          name: String(u.name).trim(),
          role: toPrismaRole(u.role),
          jobTitle: u.jobTitle || null,
          dni: u.dni || null,
          phone: u.phone || null,
          active: u.active !== false,
          passwordHash: pwHash,
          mustChangePassword: u.mustChangePassword !== false,
          passwordChangeCount: 0,
          createdAt: nowIso,
          updatedAt: nowIso
        })
      });

      if (!insertRes?.ok) {
        return NextResponse.json(
          { success: false, error: 'No se pudo sincronizar el empleado en Supabase.' },
          { status: 500 }
        );
      }

      return NextResponse.json({ success: true, userId: newId });
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Error sincronizando empleado.' },
      { status: 500 }
    );
  }
}
