// ==============================================================================
// POST /api/auth/login
// Autenticación segura contra Supabase REST API (y respaldo Prisma si aplica)
// ==============================================================================

import { NextRequest, NextResponse } from 'next/server';
import { verifyPassword } from '../../../../lib/security/password';
import { checkRateLimit, getClientIp } from '../../../../lib/security/rateLimit';
import { getSessionCookieOptions, signSessionToken } from '../../../../lib/security/session';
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

export async function POST(request: NextRequest) {
  const ip = getClientIp(request.headers);
  const limit = checkRateLimit(`login:${ip}`, 15, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { success: false, error: `Demasiados intentos fallidos. Espere ${limit.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  try {
    const { email, password } = (await request.json()) as { email?: string; password?: string };
    if (!email || !password) {
      return NextResponse.json(
        { success: false, error: 'Correo y contraseña obligatorios.' },
        { status: 400 }
      );
    }

    const cleanEmail = email.trim().toLowerCase();

    if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
      const sbRes = await supabaseRest(`User?email=eq.${encodeURIComponent(cleanEmail)}&select=*`);
      const sbUser = Array.isArray(sbRes?.data) ? sbRes.data[0] : null;

      if (!sbUser) {
        return NextResponse.json(
          { success: false, error: 'No existe una cuenta registrada con ese correo electrónico.' },
          { status: 401 }
        );
      }

      if (!sbUser.active) {
        return NextResponse.json(
          {
            success: false,
            error: sbUser.mustChangePassword
              ? 'Cuenta pendiente de verificación. Tocá el botón "Verificar Usuario" en tu correo y completá la activación.'
              : 'Usuario suspendido por el administrador de su empresa.'
          },
          { status: 403 }
        );
      }

      const storedHash = String(sbUser.passwordHash || '');
      const validSha = await verifyPasswordSha256(password, storedHash);
      let validScrypt = false;
      if (!validSha && storedHash.includes(':')) {
        try {
          validScrypt = verifyPassword(password, storedHash);
        } catch {
          validScrypt = false;
        }
      }

      if (!validSha && !validScrypt) {
        return NextResponse.json(
          { success: false, error: 'Contraseña incorrecta. Verificá tus credenciales.' },
          { status: 401 }
        );
      }

      let sbCompany: any = null;
      if (sbUser.companyId) {
        const cRes = await supabaseRest(`Company?id=eq.${encodeURIComponent(sbUser.companyId)}&select=*`);
        sbCompany = Array.isArray(cRes?.data) ? cRes.data[0] : null;
      }

      const role = mapPrismaRole(sbUser.role);
      const subStatus = (sbCompany?.subscriptionStatus as SubscriptionStatus) || 'UNPAID';

      const token = signSessionToken({
        userId: sbUser.id,
        email: sbUser.email,
        name: sbUser.name,
        role,
        companyId: sbUser.companyId || undefined,
        subscriptionStatus: role === 'SUPERADMIN' ? 'ACTIVE' : subStatus,
        authProvider: 'CREDENTIALS'
      });

      const response = NextResponse.json({
        success: true,
        user: {
          id: sbUser.id,
          companyId: sbUser.companyId || sbCompany?.id || undefined,
          name: sbUser.name,
          email: sbUser.email,
          role,
          jobTitle: sbUser.jobTitle,
          active: Boolean(sbUser.active)
        },
        company: sbCompany
          ? {
              id: sbCompany.id,
              name: sbCompany.legalName,
              cuit: sbCompany.cuit || '',
              contactEmail: sbCompany.contactEmail || cleanEmail,
              plan: sbCompany.plan,
              subscriptionStatus: sbCompany.subscriptionStatus,
              billingProvider: sbCompany.billingProvider || 'MERCADOPAGO',
              billingMode: sbCompany.externalSubscriptionId ? 'AUTO_RECURRING' : 'ONE_TIME',
              mpPreapprovalId: sbCompany.externalSubscriptionId || undefined,
              subscriptionExpiresAt: sbCompany.subscriptionExpiresAt || undefined,
              maxMachines: sbCompany.maxMachines || 25,
              maxUsers: sbCompany.maxUsers || 60,
              active: Boolean(sbCompany.active)
            }
          : null,
        subscriptionStatus: role === 'SUPERADMIN' ? 'ACTIVE' : subStatus
      });

      response.cookies.set({
        ...getSessionCookieOptions(),
        value: token
      });
      return response;
    }

    return NextResponse.json({
      success: true,
      mode: 'CLIENT_HYBRID',
      message: 'Sin DB conectada; validación delegada al cliente.'
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Error interno de autenticación.' },
      { status: 500 }
    );
  }
}
