// ==============================================================================
// POST /api/auth/password
// Actualiza la contraseña del usuario autenticado (hash PBKDF2 / scrypt en Supabase y Prisma).
// Los administradores (ADMIN / SUPERADMIN) pueden cambiarla sin límite.
// ==============================================================================

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '../../../../lib/prisma';
import { guardApiRequest } from '../../../../lib/security/authGuard';
import { hashPassword, verifyPassword } from '../../../../lib/security/password';
import { hashPasswordSha256, supabaseRest, verifyPasswordSha256 } from '../../../../lib/supabaseRest';

export async function POST(request: NextRequest) {
  const guard = guardApiRequest(request, { requireActiveSubscription: false });
  if (!guard.authorized && guard.errorResponse) return guard.errorResponse;

  try {
    const { currentPassword, newPassword } = (await request.json()) as {
      currentPassword?: string;
      newPassword?: string;
    };

    if (!newPassword || newPassword.length < 6) {
      return NextResponse.json(
        { success: false, error: 'La nueva contraseña debe tener al menos 6 caracteres.' },
        { status: 400 }
      );
    }

    const userId = guard.session?.userId;
    const isAdminRole = guard.session?.role === 'ADMIN' || guard.session?.role === 'SUPERADMIN';

    // 1. Actualización en Supabase REST API si está configurada
    if (process.env.SUPABASE_SERVICE_ROLE_KEY && userId) {
      const sbRes = await supabaseRest(
        `User?id=eq.${encodeURIComponent(userId)}&select=id,role,passwordHash,passwordChangeCount`
      );
      const sbUser = Array.isArray(sbRes?.data) ? sbRes.data[0] : null;

      if (sbUser) {
        if (!isAdminRole && Number(sbUser.passwordChangeCount || 0) >= 1) {
          return NextResponse.json(
            {
              success: false,
              error: 'Ya utilizaste el único cambio de contraseña permitido por tu empresa.'
            },
            { status: 403 }
          );
        }

        // SEGURIDAD: Validación estricta obligatoria de la contraseña actual si existe hash previo
        if (sbUser.passwordHash) {
          const cleanCurrent = String(currentPassword || '');
          if (!cleanCurrent) {
            return NextResponse.json(
              { success: false, error: 'La contraseña actual ingresada es incorrecta.' },
              { status: 401 }
            );
          }

          const isValidSha = await verifyPasswordSha256(cleanCurrent, sbUser.passwordHash);
          let isValidScrypt = false;
          if (!isValidSha && String(sbUser.passwordHash).includes(':')) {
            try {
              isValidScrypt = verifyPassword(cleanCurrent, sbUser.passwordHash);
            } catch {
              isValidScrypt = false;
            }
          }

          if (!isValidSha && !isValidScrypt) {
            return NextResponse.json(
              { success: false, error: 'La contraseña actual ingresada es incorrecta.' },
              { status: 401 }
            );
          }
        }

        const newHash = await hashPasswordSha256(newPassword);
        const patchRes = await supabaseRest(`User?id=eq.${encodeURIComponent(sbUser.id)}`, {
          method: 'PATCH',
          body: JSON.stringify({
            passwordHash: newHash,
            passwordChangeCount: Number(sbUser.passwordChangeCount || 0) + 1,
            mustChangePassword: false,
            updatedAt: new Date().toISOString()
          })
        });

        if (!patchRes?.ok) {
          return NextResponse.json(
            { success: false, error: 'No se pudo actualizar la contraseña en Supabase.' },
            { status: 500 }
          );
        }
      }
    }

    // 2. Respaldo en Prisma si la base de datos relacional está configurada
    if (process.env.DATABASE_URL && userId) {
      try {
        const user = await prisma.user.findUnique({ where: { id: userId } });
        if (user) {
          if (!isAdminRole && user.passwordChangeCount >= 1) {
            return NextResponse.json(
              {
                success: false,
                error: 'Ya utilizaste el único cambio de contraseña permitido por tu empresa.'
              },
              { status: 403 }
            );
          }

          if (user.passwordHash) {
            const cleanCurrent = String(currentPassword || '');
            if (!cleanCurrent || !verifyPassword(cleanCurrent, user.passwordHash)) {
              return NextResponse.json(
                { success: false, error: 'La contraseña actual ingresada es incorrecta.' },
                { status: 401 }
              );
            }
          }

          await prisma.user.update({
            where: { id: user.id },
            data: {
              passwordHash: hashPassword(newPassword),
              passwordChangeCount: user.passwordChangeCount + 1,
              mustChangePassword: false
            }
          });
        }
      } catch (dbErr) {
        console.warn('No se pudo actualizar clave en Prisma:', dbErr);
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Contraseña actualizada correctamente.'
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Error al actualizar la contraseña.' },
      { status: 500 }
    );
  }
}
