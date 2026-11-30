// ==============================================================================
// POST /api/auth/send-verification
// Envía código de verificación de 6 dígitos vía Resend (NoResponder@busago.studio)
// ==============================================================================

import { NextRequest, NextResponse } from 'next/server';
import { checkRateLimit, getClientIp } from '../../../../lib/security/rateLimit';
import { supabaseRest } from '../../../../lib/supabaseRest';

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

async function signCodeToken(email: string, code: string, expiresAt: number): Promise<string> {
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
  return Array.from(new Uint8Array(sigBuf))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request.headers);
  const limit = checkRateLimit(`verify-mail:${ip}`, 8, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { success: false, error: `Demasiados envíos. Esperá ${limit.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  try {
    const { email, name } = (await request.json()) as { email?: string; name?: string };
    const cleanEmail = email?.trim().toLowerCase();
    const cleanName = name?.trim() || 'Usuario';

    if (!cleanEmail || !cleanEmail.includes('@')) {
      return NextResponse.json({ success: false, error: 'Ingresá un correo electrónico válido.' }, { status: 400 });
    }

    // 1. Verificar que el correo no exista ya en Supabase
    if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
      const check = await supabaseRest(`User?email=eq.${encodeURIComponent(cleanEmail)}&select=id`);
      if (check?.ok && Array.isArray(check.data) && check.data.length > 0) {
        return NextResponse.json(
          { success: false, error: 'Ya existe una cuenta registrada con ese correo. Iniciá sesión con tu clave.' },
          { status: 409 }
        );
      }
    }

    const resendKey = process.env.RESEND_API_KEY?.trim();
    if (!resendKey) {
      return NextResponse.json(
        { success: false, error: 'Falta configurar RESEND_API_KEY en Cloudflare.' },
        { status: 500 }
      );
    }

    // 2. Generar código de 6 dígitos y token firmado válido por 15 minutos
    const code = String(Math.floor(100000 + Math.random() * 900000));
    const expiresAt = Date.now() + 15 * 60 * 1000;
    const sig = await signCodeToken(cleanEmail, code, expiresAt);

    // 3. Enviar email vía Resend desde NoResponder@busago.studio
    const resendRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: 'ForkLift <NoResponder@busago.studio>',
        to: [cleanEmail],
        subject: `Tu código de verificación ForkLift: ${code}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; background: #0f172a; color: #f8fafc; padding: 28px; border-radius: 16px; border: 1px solid #334155;">
            <h2 style="margin: 0 0 12px; color: #f59e0b;">ForkLift · Verificación de Correo</h2>
            <p style="font-size: 14px; color: #cbd5e1; line-height: 1.5;">
              Hola <strong>${cleanName}</strong>, ingresá este código de 6 dígitos para confirmar tu correo y crear tu cuenta:
            </p>
            <div style="margin: 22px 0; padding: 16px; background: #020617; border: 1px solid #f59e0b; border-radius: 12px; text-align: center; font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #fbbf24;">
              ${code}
            </div>
            <p style="font-size: 12px; color: #94a3b8;">
              Este código vence en 15 minutos. Si no solicitaste esta cuenta, podés ignorar este mensaje.
            </p>
          </div>
        `
      })
    });

    const resendData: any = await resendRes.json();
    if (!resendRes.ok) {
      return NextResponse.json(
        {
          success: false,
          error: resendData?.message || 'Resend no pudo enviar el correo de verificación.'
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      success: true,
      verificationToken: `${expiresAt}:${sig}`
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Error enviando código de verificación.' },
      { status: 500 }
    );
  }
}
