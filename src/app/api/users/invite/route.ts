// ==============================================================================
// POST /api/users/invite
// Paso 1 de alta de empleado: guarda al usuario en Supabase como PENDIENTE
// (active: false) y envía email de verificación con Resend (NoResponder@busago.studio).
// ==============================================================================

import { NextRequest, NextResponse } from 'next/server';
import { guardApiRequest } from '../../../../lib/security/authGuard';
import { hashPasswordSha256, supabaseRest } from '../../../../lib/supabaseRest';
import { signEmployeeInviteToken } from '../../../../lib/security/inviteToken';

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

    const isSuperAdmin = guard.session?.role === 'SUPERADMIN';
    const callerCompanyId = guard.companyId;

    if (!isSuperAdmin) {
      if (u?.role === 'SUPERADMIN') {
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
      if (u) u.companyId = callerCompanyId;
      if (comp) comp.id = callerCompanyId;
    }

    const cleanEmail = String(u?.email || '').trim().toLowerCase();
    const cleanName = String(u?.name || '').trim();
    const rawPassword = String(u?.initialPasswordAssignedByAdmin || u?.password || '').trim();

    if (!cleanEmail || !cleanEmail.includes('@') || !cleanName) {
      return NextResponse.json(
        { success: false, error: 'Nombre y correo electrónico del empleado son obligatorios.' },
        { status: 400 }
      );
    }

    if (!rawPassword || rawPassword.length < 4) {
      return NextResponse.json(
        { success: false, error: 'Debés asignar una contraseña inicial (mínimo 4 caracteres).' },
        { status: 400 }
      );
    }

    if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
      return NextResponse.json(
        { success: false, error: 'Falta SUPABASE_SERVICE_ROLE_KEY en el servidor.' },
        { status: 500 }
      );
    }

    const resendKey = process.env.RESEND_API_KEY?.trim();
    if (!resendKey) {
      return NextResponse.json(
        { success: false, error: 'Falta RESEND_API_KEY en el servidor.' },
        { status: 500 }
      );
    }

    // 1. Verificar si ya existe en Supabase
    const existingRes = await supabaseRest(
      `User?email=eq.${encodeURIComponent(cleanEmail)}&select=id,active`
    );
    const existingUser = Array.isArray(existingRes?.data) ? existingRes.data[0] : null;
    if (existingUser?.active) {
      return NextResponse.json(
        { success: false, error: 'Ya existe un empleado activo registrado con ese correo electrónico.' },
        { status: 409 }
      );
    }

    const nowIso = new Date().toISOString();
    const targetUserId = existingUser?.id || u.id || `user-${Date.now()}`;

    // 2. Asegurar que la empresa exista en Supabase
    if (comp?.id && comp?.name) {
      const safeSlug =
        comp.slug ||
        String(comp.name)
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '') +
          '-' +
          String(comp.id).slice(-4);
      const safeCuit = comp.cuit?.trim() || `30-${String(Date.now()).slice(-8)}-9`;

      await supabaseRest('Company?on_conflict=id', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
        body: JSON.stringify({
          id: comp.id,
          legalName: comp.name,
          cuit: safeCuit,
          slug: safeSlug,
          contactEmail: comp.contactEmail || cleanEmail,
          plan: comp.plan || 'PROFESSIONAL',
          subscriptionStatus: comp.subscriptionStatus || 'ACTIVE',
          billingProvider: comp.billingProvider || 'MERCADOPAGO',
          maxMachines: comp.maxMachines || 25,
          maxUsers: comp.maxUsers || 60,
          createdAt: comp.createdAt ? new Date(comp.createdAt).toISOString() : nowIso,
          updatedAt: nowIso
        })
      });
    }

    // 3. Guardar empleado en Supabase con active: false hasta completar los 2 pasos
    const passwordHash = await hashPasswordSha256(rawPassword);
    const userPayload: Record<string, any> = {
      id: targetUserId,
      companyId: comp?.id || u.companyId || null,
      name: cleanName,
      email: cleanEmail,
      role: toPrismaRole(u.role),
      jobTitle: u.jobTitle || null,
      dni: u.dni || null,
      phone: u.phone || null,
      active: false,
      passwordHash,
      mustChangePassword: true,
      updatedAt: nowIso
    };

    if (!existingUser) {
      userPayload.createdAt = nowIso;
    }

    const saveRes = await supabaseRest('User?on_conflict=email', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
      body: JSON.stringify(userPayload)
    });

    if (!saveRes?.ok) {
      return NextResponse.json(
        { success: false, error: 'No se pudo registrar el empleado pendiente en Supabase.' },
        { status: 500 }
      );
    }

    // 4. Generar enlace firmado de verificación (válido por 7 días)
    const token = await signEmployeeInviteToken({
      userId: targetUserId,
      email: cleanEmail,
      companyId: comp?.id || u.companyId || '',
      companyName: comp?.name || 'Tu Empresa',
      name: cleanName,
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000
    });

    const origin = request.nextUrl.origin || 'https://forklift.busago.studio';
    const verifyUrl = `${origin}/?verify_employee=${encodeURIComponent(token)}`;

    // 5. Enviar correo con Resend desde NoResponder@busago.studio
    const resendRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: 'ForkLift <NoResponder@busago.studio>',
        to: [cleanEmail],
        subject: `Verificá tu cuenta de empleado en ${comp?.name || 'ForkLift'}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; background: #0f172a; color: #f8fafc; padding: 28px; border-radius: 16px; border: 1px solid #334155;">
            <h2 style="margin: 0 0 12px; color: #f59e0b;">ForkLift · Alta de Empleado</h2>
            <p style="font-size: 14px; color: #cbd5e1; line-height: 1.6;">
              Hola <strong>${cleanName}</strong>, el administrador de <strong>${comp?.name || 'tu empresa'}</strong> te dio de alta en ForkLift.
            </p>
            <p style="font-size: 14px; color: #cbd5e1; line-height: 1.6;">
              Para activar tu cuenta debés completar <strong>2 pasos de seguridad</strong>:
            </p>
            <ol style="font-size: 13px; color: #94a3b8; line-height: 1.6; padding-left: 18px;">
              <li>Hacé clic en el botón <strong>Verificar Usuario</strong> de este correo.</li>
              <li>Ingresá tu correo y la <strong>contraseña inicial</strong> que te entregó tu administrador.</li>
            </ol>
            <div style="margin: 26px 0; text-align: center;">
              <a href="${verifyUrl}" style="display: inline-block; background: #4f46e5; color: #ffffff; text-decoration: none; font-weight: bold; font-size: 15px; padding: 14px 28px; border-radius: 12px;">
                Verificar Usuario
              </a>
            </div>
            <p style="font-size: 12px; color: #64748b; line-height: 1.5;">
              Por seguridad, si no ingresás la contraseña asignada por el administrador la cuenta no se activará. Este enlace vence en 7 días.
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
      userId: targetUserId,
      message: 'Éxito: enviado correo de verificación.'
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Error enviando invitación al empleado.' },
      { status: 500 }
    );
  }
}
