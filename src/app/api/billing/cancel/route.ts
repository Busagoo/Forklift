// ==============================================================================
// POST /api/billing/cancel
// Cancela el débito automático (/preapproval) directamente en Mercado Pago
// Protegido por autenticación de sesión: solo el titular de la cuenta o SUPERADMIN
// puede cancelar su propia suscripción.
// ==============================================================================

import { NextRequest, NextResponse } from 'next/server';
import { guardApiRequest } from '../../../../lib/security/authGuard';

export async function POST(request: NextRequest) {
  const guard = guardApiRequest(request, {
    allowedRoles: ['SUPERADMIN', 'ADMIN'],
    requireActiveSubscription: false
  });
  if (!guard.authorized && guard.errorResponse) return guard.errorResponse;

  const mpAccessToken = process.env.MP_ACCESS_TOKEN?.trim();
  if (!mpAccessToken) {
    return NextResponse.json({ success: false, error: 'MP_ACCESS_TOKEN no configurado.' }, { status: 500 });
  }

  try {
    const body: any = await request.json();
    const isSuperAdmin = guard.session?.role === 'SUPERADMIN';

    // Aislamiento: administradores solo pueden cancelar sobre su propio email
    const targetEmail = isSuperAdmin
      ? (body?.payerEmail ? String(body.payerEmail).trim().toLowerCase() : guard.session?.email)
      : guard.session?.email?.trim().toLowerCase();

    let preapprovalId = body?.preapprovalId ? String(body.preapprovalId).trim() : '';

    // Si no se proporcionó preapprovalId o es un administrador regular, buscar suscripciones
    // autorizadas asociadas estrictamente al email del titular
    if (!preapprovalId && targetEmail) {
      const searchRes = await fetch(
        `https://api.mercadopago.com/preapproval/search?payer_email=${encodeURIComponent(
          targetEmail
        )}&status=authorized`,
        { headers: { Authorization: `Bearer ${mpAccessToken}` } }
      );
      const searchData: any = await searchRes.json();
      const results: any[] = Array.isArray(searchData?.results) ? searchData.results : [];
      if (results[0]?.id) {
        preapprovalId = results[0].id;
      }
    } else if (preapprovalId && !isSuperAdmin && targetEmail) {
      // Si el cliente envió un preapprovalId pero no es SuperAdmin, validar que coincida
      // con las autorizaciones del email del titular antes de cancelar
      const verifyRes = await fetch(`https://api.mercadopago.com/preapproval/${encodeURIComponent(preapprovalId)}`, {
        headers: { Authorization: `Bearer ${mpAccessToken}` }
      });
      if (verifyRes.ok) {
        const verifyData: any = await verifyRes.json();
        const payerEmail = String(verifyData?.payer_email || '').trim().toLowerCase();
        if (payerEmail && payerEmail !== targetEmail) {
          return NextResponse.json(
            { success: false, error: 'No autorizado para cancelar una suscripción ajena.' },
            { status: 403 }
          );
        }
      }
    }

    if (preapprovalId) {
      const cancelRes = await fetch(`https://api.mercadopago.com/preapproval/${encodeURIComponent(preapprovalId)}`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${mpAccessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ status: 'cancelled' })
      });
      const cancelData: any = await cancelRes.json();
      if (!cancelRes.ok) {
        return NextResponse.json(
          {
            success: false,
            error: cancelData?.message || 'Mercado Pago no pudo cancelar la suscripción.'
          },
          { status: 502 }
        );
      }
    }

    return NextResponse.json({ success: true, cancelled: true, preapprovalId: preapprovalId || null });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message || 'Error cancelando débito.' }, { status: 500 });
  }
}
