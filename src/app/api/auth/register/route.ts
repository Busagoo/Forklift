// ==============================================================================
// POST /api/auth/register
// Verifica el código enviado por Resend y registra el usuario en Supabase
// ==============================================================================

import { NextRequest, NextResponse } from 'next/server';
import { checkRateLimit, getClientIp } from '../../../../lib/security/rateLimit';
import { getSessionCookieOptions, signSessionToken } from '../../../../lib/security/session';
import { hashPasswordSha256, supabaseRest } from '../../../../lib/supabaseRest';

function getVerifySecret(): string {
  const secret = process.env.SESSION_SECRET || process.env.RESEND_API_KEY;
  if (secret && secret.length >= 16) {
    return secret;
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('⚠️ [CRITICAL] Clave de verificación no configurada en entorno productivo.');
  }
  return 'forklift-verify-secret';
}

async function verifyCodeToken(email: string, code: string, token: string): Promise<boolean> {
  const [expStr, expectedSig] = (token || '').split(':');
  const expiresAt = Number(expStr);
  if (!expiresAt || !expectedSig || Date.now() > expiresAt) return false;

  const secret = getVerifySecret();
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBuf = await crypto.subtle.sign('HMAC', key, encoder.encode(`${email}:${code}:${expiresAt}`));
  const actualSig = Array.from(new Uint8Array(sigBuf))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
  return actualSig === expectedSig;
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request.headers);
  const limit = checkRateLimit(`register:${ip}`, 15, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { success: false, error: `Demasiados intentos. Espere ${limit.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  try {
    const { name, email, password, verificationCode, verificationToken } = (await request.json()) as {
      name?: string;
      email?: string;
      password?: string;
      verificationCode?: string;
      verificationToken?: string;
    };

    const cleanName = name?.trim();
    const cleanEmail = email?.trim().toLowerCase();

    if (!cleanName || !cleanEmail || !cleanEmail.includes('@')) {
      return NextResponse.json(
        { success: false, error: 'Nombre completo y correo válido son obligatorios.' },
        { status: 400 }
      );
    }

    if (!password || password.length < 6) {
      return NextResponse.json(
        { success: false, error: 'La contraseña debe tener al menos 6 caracteres.' },
        { status: 400 }
      );
    }

    if (process.env.RESEND_API_KEY) {
      const cleanCode = String(verificationCode || '').trim();
      const valid = await verifyCodeToken(cleanEmail, cleanCode, String(verificationToken || ''));
      if (!valid) {
        return NextResponse.json(
          { success: false, error: 'El código de verificación es incorrecto o expiró.' },
          { status: 400 }
        );
      }
    }

    const userId = `usr-${Date.now()}`;
    const nowIso = new Date().toISOString();

    if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
      const check = await supabaseRest(`User?email=eq.${encodeURIComponent(cleanEmail)}&select=id`);
      if (check?.ok && Array.isArray(check.data) && check.data.length > 0) {
        return NextResponse.json(
          { success: false, error: 'Ya existe una cuenta registrada con ese correo. Iniciá sesión con tu clave.' },
          { status: 409 }
        );
      }

      const pwHash = await hashPasswordSha256(password);
      const insertRes = await supabaseRest('User', {
        method: 'POST',
        body: JSON.stringify({
          id: userId,
          email: cleanEmail,
          name: cleanName,
          role: 'ADMIN',
          jobTitle: 'Titular / Administrador de Empresa',
          active: true,
          passwordHash: pwHash,
          mustChangePassword: false,
          passwordChangeCount: 0,
          createdAt: nowIso,
          updatedAt: nowIso
        })
      });

      if (!insertRes?.ok) {
        return NextResponse.json(
          { success: false, error: 'No se pudo guardar el usuario en Supabase.' },
          { status: 500 }
        );
      }
    }

    const token = signSessionToken({
      userId,
      email: cleanEmail,
      name: cleanName,
      role: 'ADMIN',
      subscriptionStatus: 'UNPAID',
      authProvider: 'CREDENTIALS'
    });

    const response = NextResponse.json({
      success: true,
      user: {
        id: userId,
        email: cleanEmail,
        name: cleanName,
        role: 'ADMIN',
        jobTitle: 'Titular / Administrador de Empresa',
        active: true
      }
    });

    response.cookies.set({
      ...getSessionCookieOptions(),
      value: token
    });
    return response;
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Error al registrar la cuenta.' },
      { status: 500 }
    );
  }
}
