// ==============================================================================
// POST /api/billing/checkout
// Genera preferencia de pago único o suscripción (/preapproval_plan) en Mercado Pago
// ==============================================================================

import { NextRequest, NextResponse } from 'next/server';
import {
  SAAS_PLAN_CATALOG,
  CompanySubscriptionPlan,
  STAFF_TRAINING_ADDON_ARS
} from '../../../../types/company';

export async function POST(request: NextRequest) {
  try {
    const body: any = await request.json();
    const planKey = String(body.plan || 'PROFESSIONAL').toUpperCase() as CompanySubscriptionPlan;
    const planSpec = SAAS_PLAN_CATALOG[planKey] || SAAS_PLAN_CATALOG.PROFESSIONAL;

    const mpAccessToken = process.env.MP_ACCESS_TOKEN?.trim();
    if (!mpAccessToken) {
      return NextResponse.json(
        {
          success: false,
          error: 'Falta configurar MP_ACCESS_TOKEN en Cloudflare Secrets.'
        },
        { status: 400 }
      );
    }

    const url = new URL(request.url);
    const origin = request.headers.get('origin') || url.origin;
    const externalReference = `FGMAO_${Date.now()}_${planKey}`;
    const billingMode =
      body.billingMode === 'TRIAL_7_DAYS'
        ? 'TRIAL_7_DAYS'
        : body.billingMode === 'AUTO_RECURRING'
        ? 'AUTO_RECURRING'
        : 'ONE_TIME';

    // Opción B/C: Suscripción mensual automática o Prueba Gratuita 7 días (/preapproval_plan sin bloqueo de email)
    if (billingMode === 'AUTO_RECURRING' || billingMode === 'TRIAL_7_DAYS') {
      const isTrial = billingMode === 'TRIAL_7_DAYS';
      const autoRecurring: Record<string, unknown> = {
        frequency: 1,
        frequency_type: 'months',
        transaction_amount: planSpec.priceArsMonthly,
        currency_id: 'ARS'
      };
      if (isTrial) {
        autoRecurring.free_trial = {
          frequency: 7,
          frequency_type: 'days'
        };
      }

      const preRes = await fetch('https://api.mercadopago.com/preapproval_plan', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${mpAccessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          reason: `ForkLift ${planSpec.id}${isTrial ? ' - 7 dias gratis' : ''} (${String(body.companyName || 'Empresa').slice(0, 20)})`.slice(0, 60),
          auto_recurring: autoRecurring,
          back_url: `${origin}/?billing=success&ref=${externalReference}&mode=${isTrial ? 'trial' : 'auto'}`
        })
      });

      const preData: any = await preRes.json();
      if (!preRes.ok || !preData.init_point) {
        return NextResponse.json(
          {
            success: false,
            error:
              preData?.message ||
              preData?.error ||
              'No se pudo iniciar la suscripción automática en Mercado Pago.'
          },
          { status: 502 }
        );
      }

      return NextResponse.json({
        success: true,
        mode: 'LIVE_GATEWAY',
        billingMode,
        provider: 'MERCADOPAGO',
        checkoutUrl: preData.init_point,
        preapprovalId: preData.id,
        externalReference
      });
    }

    const includeStaffTraining = Boolean(body.includeStaffTraining);
    const preferenceItems: any[] = [
      {
        id: planSpec.id,
        title: `Control de Autoelevadores - ${planSpec.name} (${body.companyName || 'Empresa'})`,
        quantity: 1,
        currency_id: 'ARS',
        unit_price: planSpec.priceArsMonthly
      }
    ];
    if (includeStaffTraining) {
      preferenceItems.push({
        id: 'STAFF_TRAINING',
        title: 'Capacitación Presencial de Personal en Planta (Uso óptimo de ForkLift)',
        quantity: 1,
        currency_id: 'ARS',
        unit_price: STAFF_TRAINING_ADDON_ARS
      });
    }

    // Opción A: Pago único por 30 días (Checkout Pro sin bloqueo de email)
    const mpRes = await fetch('https://api.mercadopago.com/checkout/preferences', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${mpAccessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        items: preferenceItems,
        payer: {
          name: String(body.companyName || 'Cliente').trim()
        },
        external_reference: externalReference,
        metadata: {
          company_name: body.companyName,
          cuit: body.cuit,
          plan: planSpec.id,
          payer_email: body.payerEmail,
          include_staff_training: includeStaffTraining
        },
        back_urls: {
          success: `${origin}/?billing=success&ref=${externalReference}`,
          failure: `${origin}/?billing=failure`,
          pending: `${origin}/?billing=pending`
        },
        auto_return: 'approved',
        notification_url: `${origin}/api/billing/webhook?provider=mercadopago`
      })
    });

    const mpData: any = await mpRes.json();
    if (!mpRes.ok || !mpData.init_point) {
      return NextResponse.json(
        {
          success: false,
          error: mpData?.message || mpData?.error || 'Error creando la preferencia en Mercado Pago.'
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      success: true,
      mode: 'LIVE_GATEWAY',
      provider: 'MERCADOPAGO',
      checkoutUrl: mpData.init_point,
      externalReference
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Error procesando el checkout.' },
      { status: 500 }
    );
  }
}
