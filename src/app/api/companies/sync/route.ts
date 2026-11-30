// ==============================================================================
// POST /api/companies/sync
// Sincroniza empresa y estado de suscripción en Supabase REST API
// Restringido estrictamente al rol SUPERADMIN para evitar evasión de facturación.
// ==============================================================================

import { NextRequest, NextResponse } from 'next/server';
import { guardApiRequest } from '../../../../lib/security/authGuard';
import { supabaseRest } from '../../../../lib/supabaseRest';

export async function POST(request: NextRequest) {
  const guard = guardApiRequest(request, { allowedRoles: ['SUPERADMIN'] });
  if (!guard.authorized && guard.errorResponse) return guard.errorResponse;

  try {
    const body: any = await request.json();
    const c = body?.company;
    if (!c?.id || !c?.name) {
      return NextResponse.json({ success: false, error: 'Datos de empresa inválidos.' }, { status: 400 });
    }

    const nowIso = new Date().toISOString();
    const safeSlug =
      c.slug ||
      String(c.name)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '') +
        '-' +
        String(c.id).slice(-4);
    const safeCuit = c.cuit?.trim() || `30-${String(Date.now()).slice(-8)}-9`;

    if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
      await supabaseRest('Company?on_conflict=id', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
        body: JSON.stringify({
          id: c.id,
          legalName: c.name,
          cuit: safeCuit,
          slug: safeSlug,
          contactEmail: c.contactEmail || '',
          contactPhone: c.contactPhone || null,
          address: c.address || null,
          plan: c.plan || 'PROFESSIONAL',
          subscriptionStatus: c.subscriptionStatus || 'UNPAID',
          billingProvider: c.billingProvider || 'MERCADOPAGO',
          externalSubscriptionId: c.mpPreapprovalId || null,
          subscriptionExpiresAt: c.subscriptionExpiresAt
            ? new Date(c.subscriptionExpiresAt).toISOString()
            : null,
          maxMachines: c.maxMachines || 25,
          maxUsers: c.maxUsers || 60,
          active: true,
          alertEmails: c.contactEmail ? [c.contactEmail] : [],
          createdAt: nowIso,
          updatedAt: nowIso
        })
      });

      if (c.ownerUserId) {
        await supabaseRest(`User?id=eq.${encodeURIComponent(c.ownerUserId)}`, {
          method: 'PATCH',
          body: JSON.stringify({ companyId: c.id, updatedAt: nowIso })
        });
      }
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Error sincronizando empresa.' },
      { status: 500 }
    );
  }
}
