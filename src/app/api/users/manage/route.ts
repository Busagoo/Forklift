// ==============================================================================
// GET & POST /api/users/manage
// Gestión real de empleados contra Supabase:
// - GET: lista empleados reales de una empresa (protegido por RBAC y tenant isolation)
// - POST TOGGLE_ACTIVE: suspende/reactiva empleado en Supabase
// - POST CHANGE_ROLE: cambia el rol en Supabase
// - POST REMOVE_FROM_COMPANY: desactiva (active: false) y desvincula (companyId: null)
//   protegiendo al fundador, permitiendo que otra empresa lo vuelva a invitar.
// - POST SEND_DELETE_CODE / DELETE_OWN_ACCOUNT: eliminación definitiva de la cuenta propia.
// ==============================================================================

import { NextRequest, NextResponse } from 'next/server';
import { guardApiRequest } from '../../../../lib/security/authGuard';
import { supabaseRest } from '../../../../lib/supabaseRest';
import { UserRole } from '../../../../types/gmao';

function getDeleteSecret(): string {
  const secret =
    process.env.SESSION_SECRET ||
    process.env.RESEND_API_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (secret && secret.length >= 16) {
    return secret;
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('⚠️ [CRITICAL] Clave de firma para código de baja no configurada en entorno productivo.');
  }
  return 'forklift-delete-secret';
}

async function signDeleteCode(email: string, code: string, expiresAt: number): Promise<string> {
  const secret = getDeleteSecret();
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBuf = await crypto.subtle.sign(
    'HMAC',
    key,
    enc.encode(`${email.trim().toLowerCase()}:DELETE:${code}:${expiresAt}`)
  );
  return Array.from(new Uint8Array(sigBuf))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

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

export async function GET(request: NextRequest) {
  const guard = guardApiRequest(request, {
    allowedRoles: ['SUPERADMIN', 'ADMIN', 'COORDINADOR'],
    requireActiveSubscription: false
  });
  if (!guard.authorized && guard.errorResponse) return guard.errorResponse;

  const isSuperAdmin = guard.session?.role === 'SUPERADMIN';
  const queryCompanyId = request.nextUrl.searchParams.get('companyId')?.trim();
  const targetCompanyId = isSuperAdmin ? (queryCompanyId || guard.companyId) : guard.companyId;

  if (!targetCompanyId) {
    return NextResponse.json({ success: true, users: [] });
  }

  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ success: false, error: 'Falta SUPABASE_SERVICE_ROLE_KEY.' }, { status: 500 });
  }

  const res = await supabaseRest(
    `User?companyId=eq.${encodeURIComponent(targetCompanyId)}&select=id,companyId,name,email,role,jobTitle,dni,phone,active,mustChangePassword,createdAt`
  );
  if (!res?.ok) {
    return NextResponse.json({ success: false, error: 'Error consultando empleados en Supabase.' }, { status: 500 });
  }

  const users = (Array.isArray(res.data) ? res.data : []).map((u: any) => ({
    id: u.id,
    companyId: u.companyId || undefined,
    name: u.name,
    email: u.email,
    role: mapPrismaRole(u.role),
    jobTitle: u.jobTitle || undefined,
    dni: u.dni || undefined,
    phone: u.phone || undefined,
    active: Boolean(u.active),
    authProvider: 'CREDENTIALS',
    mustChangePassword: Boolean(u.mustChangePassword),
    createdAt: u.createdAt ? new Date(u.createdAt) : new Date()
  }));

  return NextResponse.json({ success: true, users });
}

export async function POST(request: NextRequest) {
  const guard = guardApiRequest(request, { requireActiveSubscription: false });
  if (!guard.authorized && guard.errorResponse) return guard.errorResponse;

  try {
    const body: any = await request.json();
    const { action, userId, email, companyId, active, role, code, deleteToken } = body;

    if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
      return NextResponse.json({ success: false, error: 'Falta SUPABASE_SERVICE_ROLE_KEY.' }, { status: 500 });
    }

    if ((!userId && !email) || !action) {
      return NextResponse.json({ success: false, error: 'Faltan parámetros.' }, { status: 400 });
    }

    const isSuperAdmin = guard.session?.role === 'SUPERADMIN';
    const callerCompanyId = guard.companyId;

    // ============================================================================
    // 1. Acciones de eliminación de cuenta propia (DELETE)
    // ============================================================================
    if (action === 'SEND_DELETE_CODE') {
      const resendKey = process.env.RESEND_API_KEY?.trim();
      if (!resendKey) {
        return NextResponse.json({ success: false, error: 'Falta RESEND_API_KEY en el servidor.' }, { status: 500 });
      }

      let uRes = userId
        ? await supabaseRest(`User?id=eq.${encodeURIComponent(userId)}&select=id,email,name,role,companyId`)
        : null;
      let u = Array.isArray(uRes?.data) ? uRes.data[0] : null;
      if (!u && email) {
        uRes = await supabaseRest(
          `User?email=eq.${encodeURIComponent(String(email).trim().toLowerCase())}&select=id,email,name,role,companyId`
        );
        u = Array.isArray(uRes?.data) ? uRes.data[0] : null;
      }
      if (!u) {
        return NextResponse.json({ success: false, error: 'Usuario no encontrado.' }, { status: 404 });
      }

      // Solo el propio usuario (o SuperAdmin) puede solicitar código de eliminación
      if (!isSuperAdmin && guard.session?.userId !== u.id && guard.session?.email !== u.email) {
        return NextResponse.json(
          { success: false, error: 'No autorizado para eliminar la cuenta de otro usuario.' },
          { status: 403 }
        );
      }

      if (u.role === 'SUPERADMIN') {
        return NextResponse.json({ success: false, error: 'No se puede eliminar la cuenta SuperAdmin.' }, { status: 403 });
      }

      const generatedCode = String(Math.floor(100000 + Math.random() * 900000));
      const expiresAt = Date.now() + 30 * 60 * 1000;
      const sig = await signDeleteCode(u.email, generatedCode, expiresAt);

      const resendRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          from: 'ForkLift <NoResponder@busago.studio>',
          to: [u.email],
          subject: `Código para confirmar eliminación de cuenta: ${generatedCode}`,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; background: #0f172a; color: #f8fafc; padding: 28px; border-radius: 16px; border: 1px solid #7f1d1d;">
              <h2 style="margin: 0 0 12px; color: #f87171;">ForkLift · Confirmar Baja de Cuenta</h2>
              <p style="font-size: 14px; color: #cbd5e1; line-height: 1.5;">
                Hola <strong>${u.name}</strong>, solicitaste eliminar definitivamente tu cuenta en ForkLift. Ingresá este código de 6 dígitos para confirmar:
              </p>
              <div style="margin: 22px 0; padding: 16px; background: #020617; border: 1px solid #ef4444; border-radius: 12px; text-align: center; font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #fca5a5;">
                ${generatedCode}
              </div>
              <p style="font-size: 12px; color: #94a3b8;">
                Este código vence en 15 minutos. Si no solicitaste eliminar tu cuenta, ignorá este correo.
              </p>
            </div>
          `
        })
      });

      const resendData: any = await resendRes.json();
      if (!resendRes.ok) {
        return NextResponse.json(
          { success: false, error: resendData?.message || 'No se pudo enviar el correo de confirmación.' },
          { status: 502 }
        );
      }

      return NextResponse.json({
        success: true,
        deleteToken: `${expiresAt}:${sig}`
      });
    }

    if (action === 'DELETE_OWN_ACCOUNT') {
      const cleanCode = String(code || '').trim();
      const [expStr, tokenSig] = String(deleteToken || '').split(':');
      const expiresAt = Number(expStr);
      if (!cleanCode || !expiresAt || !tokenSig || Date.now() > expiresAt) {
        return NextResponse.json(
          { success: false, error: 'El código de confirmación es inválido o expiró.' },
          { status: 401 }
        );
      }

      let uRes = userId
        ? await supabaseRest(`User?id=eq.${encodeURIComponent(userId)}&select=id,email,role`)
        : null;
      let u = Array.isArray(uRes?.data) ? uRes.data[0] : null;
      if (!u && email) {
        uRes = await supabaseRest(
          `User?email=eq.${encodeURIComponent(String(email).trim().toLowerCase())}&select=id,email,role`
        );
        u = Array.isArray(uRes?.data) ? uRes.data[0] : null;
      }
      if (!u) {
        return NextResponse.json({ success: false, error: 'Usuario no encontrado.' }, { status: 404 });
      }

      if (!isSuperAdmin && guard.session?.userId !== u.id && guard.session?.email !== u.email) {
        return NextResponse.json(
          { success: false, error: 'No autorizado para eliminar la cuenta de otro usuario.' },
          { status: 403 }
        );
      }

      if (u.role === 'SUPERADMIN') {
        return NextResponse.json({ success: false, error: 'No se puede eliminar la cuenta SuperAdmin.' }, { status: 403 });
      }

      const expectedSig = await signDeleteCode(u.email, cleanCode, expiresAt);
      if (tokenSig !== expectedSig) {
        return NextResponse.json(
          { success: false, error: 'Código de verificación incorrecto.' },
          { status: 401 }
        );
      }

      const delRes = await supabaseRest(`User?id=eq.${encodeURIComponent(u.id)}`, {
        method: 'DELETE'
      });
      if (!delRes?.ok) {
        return NextResponse.json({ success: false, error: 'No se pudo eliminar la cuenta.' }, { status: 500 });
      }
      return NextResponse.json({ success: true, message: 'Cuenta eliminada definitivamente.' });
    }

    // ============================================================================
    // 2. Acciones de Administración de Personal (TOGGLE_ACTIVE, CHANGE_ROLE, REMOVE)
    // ============================================================================
    const callerRole = guard.session?.role;
    if (callerRole !== 'SUPERADMIN' && callerRole !== 'ADMIN') {
      return NextResponse.json(
        { success: false, error: 'Acceso denegado: se requieren permisos de administrador.' },
        { status: 403 }
      );
    }

    // Buscar usuario objetivo en Supabase
    let uRes = userId
      ? await supabaseRest(`User?id=eq.${encodeURIComponent(userId)}&select=*`)
      : null;
    let targetUser = Array.isArray(uRes?.data) ? uRes.data[0] : null;
    if (!targetUser && email) {
      uRes = await supabaseRest(
        `User?email=eq.${encodeURIComponent(String(email).trim().toLowerCase())}&select=*`
      );
      targetUser = Array.isArray(uRes?.data) ? uRes.data[0] : null;
    }
    if (!targetUser) {
      return NextResponse.json({ success: false, error: 'Usuario no encontrado en Supabase.' }, { status: 404 });
    }

    // Aislamiento Multi-Tenant estricto: administradores no pueden alterar empleados de otras empresas
    if (!isSuperAdmin) {
      if (targetUser.companyId && targetUser.companyId !== callerCompanyId) {
        return NextResponse.json(
          { success: false, error: 'Acceso denegado sobre empleados de otra empresa.' },
          { status: 403 }
        );
      }
      if (targetUser.role === 'SUPERADMIN') {
        return NextResponse.json(
          { success: false, error: 'No autorizado para modificar cuentas con rol SuperAdmin.' },
          { status: 403 }
        );
      }
    }

    // Verificar si el usuario objetivo es el fundador de la empresa
    let isFounder = false;
    const targetCompId = companyId || targetUser.companyId;
    if (targetCompId) {
      const cRes = await supabaseRest(`Company?id=eq.${encodeURIComponent(targetCompId)}&select=id,contactEmail`);
      const comp = Array.isArray(cRes?.data) ? cRes.data[0] : null;
      if (comp?.contactEmail && comp.contactEmail.toLowerCase() === String(targetUser.email).toLowerCase()) {
        isFounder = true;
      }
    }

    const nowIso = new Date().toISOString();

    if (action === 'TOGGLE_ACTIVE') {
      if (isFounder && active === false) {
        return NextResponse.json(
          { success: false, error: 'No se puede suspender al fundador / titular de la empresa.' },
          { status: 403 }
        );
      }
      const patchRes = await supabaseRest(`User?id=eq.${encodeURIComponent(targetUser.id)}`, {
        method: 'PATCH',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify({ active: Boolean(active), updatedAt: nowIso })
      });
      if (!patchRes?.ok) {
        return NextResponse.json({ success: false, error: 'Error actualizando estado en Supabase.' }, { status: 500 });
      }
      return NextResponse.json({ success: true });
    }

    if (action === 'CHANGE_ROLE') {
      if (!isSuperAdmin && role === 'SUPERADMIN') {
        return NextResponse.json(
          { success: false, error: 'Solo el SuperAdmin puede asignar este rol.' },
          { status: 403 }
        );
      }

      if (isFounder && role !== 'ADMIN') {
        return NextResponse.json(
          { success: false, error: 'No se puede quitar el rol ADMIN al fundador de la empresa.' },
          { status: 403 }
        );
      }
      const patchRes = await supabaseRest(`User?id=eq.${encodeURIComponent(targetUser.id)}`, {
        method: 'PATCH',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify({ role: toPrismaRole(role), updatedAt: nowIso })
      });
      if (!patchRes?.ok) {
        return NextResponse.json({ success: false, error: 'Error actualizando rol en Supabase.' }, { status: 500 });
      }
      return NextResponse.json({ success: true });
    }

    if (action === 'REMOVE_FROM_COMPANY') {
      if (isFounder) {
        return NextResponse.json(
          { success: false, error: 'No se puede eliminar al fundador / titular de la empresa.' },
          { status: 403 }
        );
      }
      // Desactivar y desvincular de la empresa para que no pueda entrar
      const patchRes = await supabaseRest(`User?id=eq.${encodeURIComponent(targetUser.id)}`, {
        method: 'PATCH',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify({
          active: false,
          companyId: null,
          updatedAt: nowIso
        })
      });
      if (!patchRes?.ok) {
        return NextResponse.json({ success: false, error: 'Error dando de baja al empleado en Supabase.' }, { status: 500 });
      }
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ success: false, error: 'Acción no soportada.' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message || 'Error gestionando usuario.' }, { status: 500 });
  }
}
