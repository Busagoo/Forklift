// ==============================================================================
// GET & POST /api/users/activate-invite
// Paso 2 de alta de empleado: el usuario ya hizo clic en "Verificar Usuario"
// (token firmado válido) y ahora debe ingresar su correo + contraseña asignada
// por el administrador para activar definitivamente su cuenta (active: true).
// ==============================================================================

import { NextRequest, NextResponse } from 'next/server';
import { verifyEmployeeInviteToken } from '../../../../lib/security/inviteToken';
import { supabaseRest, verifyPasswordSha256 } from '../../../../lib/supabaseRest';
import { UserRole } from '../../../../types/gmao';
import { SubscriptionStatus } from '../../../../types/company';

function mapPrismaRole(role: string): UserRole {
  switch (role) {
    case 'SUPERADMIN':
      return 'SUPERADMIN';
    case 'ADMIN':
      return 'ADMIN';
    case 'COORDINADOR_TALLER':
    case 'COORDINADOR':
      return 'COORDINADOR';
    case 'TECNICO_MECANICO':
    case 'TECNICO':
      return 'TECNICO';
    default:
      return 'OPERADOR';
  }
}

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get('token') || '';
  const payload = await verifyEmployeeInviteToken(token);
  if (!payload) {
    return NextResponse.json(
      { success: false, error: 'El enlace de verificación es inválido o expiró.' },
      { status: 400 }
    );
  }
  return NextResponse.json({
    success: true,
    email: payload.email,
    name: payload.name,
    companyName: payload.companyName
  });
}

export async function POST(request: NextRequest) {
  try {
    const { token, email, password } = (await request.json()) as {
      token?: string;
      email?: string;
      password?: string;
    };

    const payload = await verifyEmployeeInviteToken(token || '');
    if (!payload) {
      return NextResponse.json(
        { success: false, error: 'El enlace de verificación es inválido o expiró. Pedile al administrador un nuevo envío.' },
        { status: 401 }
      );
    }

    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail || cleanEmail !== payload.email) {
      return NextResponse.json(
        { success: false, error: 'El correo ingresado no coincide con el usuario verificado en el enlace.' },
        { status: 401 }
      );
    }

    if (!password) {
      return NextResponse.json(
        { success: false, error: 'Ingresá la contraseña que te entregó el administrador.' },
        { status: 400 }
      );
    }

    if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
      return NextResponse.json(
        { success: false, error: 'Falta SUPABASE_SERVICE_ROLE_KEY en el servidor.' },
        { status: 500 }
      );
    }

    const sbRes = await supabaseRest(`User?email=eq.${encodeURIComponent(cleanEmail)}&select=*`);
    const sbUser = Array.isArray(sbRes?.data) ? sbRes.data[0] : null;
    if (!sbUser) {
      return NextResponse.json(
        { success: false, error: 'No se encontró la invitación del usuario en la base de datos.' },
        { status: 404 }
      );
    }

    const validPassword = await verifyPasswordSha256(password, String(sbUser.passwordHash || ''));
    if (!validPassword) {
      return NextResponse.json(
        { success: false, error: 'Contraseña incorrecta. Ingresá exactamente la clave que te dio el administrador.' },
        { status: 401 }
      );
    }

    // Activar usuario en Supabase (Paso 2 completado)
    const nowIso = new Date().toISOString();
    const patchRes = await supabaseRest(`User?id=eq.${encodeURIComponent(sbUser.id)}`, {
      method: 'PATCH',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify({
        active: true,
        updatedAt: nowIso
      })
    });

    if (!patchRes?.ok) {
      return NextResponse.json(
        { success: false, error: 'No se pudo activar la cuenta en Supabase.' },
        { status: 500 }
      );
    }

    let sbCompany: any = null;
    if (sbUser.companyId) {
      const cRes = await supabaseRest(`Company?id=eq.${encodeURIComponent(sbUser.companyId)}&select=*`);
      sbCompany = Array.isArray(cRes?.data) ? cRes.data[0] : null;
    }

    return NextResponse.json({
      success: true,
      message: 'Cuenta verificada y registrada con éxito. Ya podés ingresar.',
      user: {
        id: sbUser.id,
        companyId: sbUser.companyId || undefined,
        name: sbUser.name,
        email: sbUser.email,
        role: mapPrismaRole(sbUser.role),
        jobTitle: sbUser.jobTitle || undefined,
        dni: sbUser.dni || undefined,
        phone: sbUser.phone || undefined,
        active: true,
        authProvider: 'CREDENTIALS',
        mustChangePassword: Boolean(sbUser.mustChangePassword)
      },
      company: sbCompany
        ? {
            id: sbCompany.id,
            name: sbCompany.legalName,
            cuit: sbCompany.cuit,
            slug: sbCompany.slug,
            contactEmail: sbCompany.contactEmail,
            plan: sbCompany.plan,
            subscriptionStatus: (sbCompany.subscriptionStatus || 'ACTIVE') as SubscriptionStatus,
            billingProvider: sbCompany.billingProvider || 'MERCADOPAGO',
            maxMachines: sbCompany.maxMachines || 25,
            maxUsers: sbCompany.maxUsers || 60
          }
        : null
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Error activando cuenta de empleado.' },
      { status: 500 }
    );
  }
}
