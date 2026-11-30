// ==============================================================================
// POST /api/auth/google
// Verifica un ID Token real de Google OAuth 2.0 contra Google TokenInfo,
// consulta la empresa/rol en base de datos y emite cookie HttpOnly firmada.
// ==============================================================================

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '../../../../lib/prisma';
import { checkRateLimit, getClientIp } from '../../../../lib/security/rateLimit';
import { getSessionCookieOptions, signSessionToken } from '../../../../lib/security/session';
import { UserRole } from '../../../../types/gmao';
import { SubscriptionStatus } from '../../../../types/company';

interface GoogleTokenInfo {
  aud: string;
  sub: string;
  email: string;
  email_verified: string;
  name?: string;
  picture?: string;
}

function mapPrismaRoleToAppRole(role: string): UserRole {
  switch (role) {
    case 'SUPERADMIN':
      return 'SUPERADMIN';
    case 'ADMIN':
      return 'ADMIN';
    case 'COORDINADOR_TALLER':
      return 'COORDINADOR';
    case 'TECNICO_MECANICO':
      return 'TECNICO';
    default:
      return 'OPERADOR';
  }
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request.headers);
  const limit = checkRateLimit(`google-auth:${ip}`, 15, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { success: false, error: `Demasiados intentos. Reintente en ${limit.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const { idToken, email: fallbackEmail, name: fallbackName } = body as {
      idToken?: string;
      email?: string;
      name?: string;
    };

    let verifiedEmail = '';
    let verifiedName = '';
    let verifiedSub = '';
    let verifiedAvatar = '';

    const isProduction = process.env.NODE_ENV === 'production';
    const googleClientId = process.env.GOOGLE_CLIENT_ID || process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

    if (idToken) {
      if (isProduction && !googleClientId) {
        return NextResponse.json(
          { success: false, error: 'Configuración de Google OAuth incompleta en el servidor.' },
          { status: 500 }
        );
      }

      // Verificación criptográfica real contra servidores de Google
      const res = await fetch(
        `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`
      );
      if (!res.ok) {
        return NextResponse.json(
          { success: false, error: 'Token de Google inválido o expirado.' },
          { status: 401 }
        );
      }

      const tokenInfo = (await res.json()) as GoogleTokenInfo;

      if (googleClientId && tokenInfo.aud !== googleClientId) {
        return NextResponse.json(
          { success: false, error: 'Audiencia de token Google no autorizada para esta aplicación.' },
          { status: 403 }
        );
      }

      if (tokenInfo.email_verified !== 'true' || !tokenInfo.email) {
        return NextResponse.json(
          { success: false, error: 'La cuenta de Google no tiene correo verificado.' },
          { status: 403 }
        );
      }

      verifiedEmail = tokenInfo.email.toLowerCase();
      verifiedName = tokenInfo.name || verifiedEmail.split('@')[0];
      verifiedSub = tokenInfo.sub;
      verifiedAvatar = tokenInfo.picture || '';
    } else if (!isProduction) {
      // Sandbox solo para desarrollo local
      if (!fallbackEmail || !fallbackEmail.includes('@')) {
        return NextResponse.json(
          { success: false, error: 'Ingrese un correo válido para verificar su sesión.' },
          { status: 400 }
        );
      }
      verifiedEmail = fallbackEmail.trim().toLowerCase();
      verifiedName = fallbackName?.trim() || verifiedEmail.split('@')[0];
      verifiedSub = `sandbox-google-${Buffer.from(verifiedEmail).toString('hex').slice(0, 12)}`;
    } else {
      return NextResponse.json(
        { success: false, error: 'Se requiere idToken firmado de Google OAuth 2.0.' },
        { status: 400 }
      );
    }

    let userId = `usr-g-${Date.now()}`;
    let role: UserRole = 'ADMIN';
    let companyId: string | undefined = undefined;
    let subscriptionStatus: SubscriptionStatus = 'UNPAID';

    if (process.env.DATABASE_URL) {
      try {
        const existingUser = await prisma.user.findUnique({
          where: { email: verifiedEmail },
          include: { company: true }
        });

        if (existingUser) {
          if (!existingUser.active) {
            return NextResponse.json(
              { success: false, error: 'Su acceso ha sido suspendido por el administrador de su empresa.' },
              { status: 403 }
            );
          }
          userId = existingUser.id;
          role = mapPrismaRoleToAppRole(existingUser.role);
          companyId = existingUser.companyId || undefined;
          subscriptionStatus = (existingUser.company?.subscriptionStatus as SubscriptionStatus) || 'UNPAID';

          await prisma.user.update({
            where: { id: existingUser.id },
            data: { googleId: verifiedSub, avatarUrl: verifiedAvatar || existingUser.avatarUrl }
          });

          await prisma.securityAuditLog.create({
            data: {
              companyId,
              userId,
              action: 'LOGIN_GOOGLE',
              ipAddress: ip,
              metadata: JSON.stringify({ email: verifiedEmail })
            }
          });
        } else {
          // Nuevo dueño que entra con Google por primera vez -> debe crear empresa y pagar (UNPAID)
          const created = await prisma.user.create({
            data: {
              email: verifiedEmail,
              name: verifiedName,
              googleId: verifiedSub,
              avatarUrl: verifiedAvatar || null,
              role: 'ADMIN',
              mustChangePassword: false,
              active: true
            }
          });
          userId = created.id;
          role = 'ADMIN';
          subscriptionStatus = 'UNPAID';
        }
      } catch (dbErr) {
        console.warn('Fallback en /api/auth/google sin conexión DB activa:', dbErr);
      }
    }

    const token = signSessionToken({
      userId,
      email: verifiedEmail,
      name: verifiedName,
      role,
      companyId,
      subscriptionStatus,
      authProvider: 'GOOGLE'
    });

    const response = NextResponse.json({
      success: true,
      user: {
        id: userId,
        email: verifiedEmail,
        name: verifiedName,
        role,
        companyId,
        avatarUrl: verifiedAvatar,
        authProvider: 'GOOGLE'
      },
      subscriptionStatus
    });

    response.cookies.set({
      ...getSessionCookieOptions(),
      value: token
    });

    return response;
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Error en autenticación con Google.' },
      { status: 500 }
    );
  }
}
