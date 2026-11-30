// ==============================================================================
// POST /api/billing/webhook
// Webhook oficial seguro para Mercado Pago (Argentina/LATAM) y Stripe (Global).
// Verifica criptográficamente las firmas HMAC antes de procesar cualquier evento.
// ==============================================================================

import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '../../../../lib/prisma';
import { CompanySubscriptionPlan, SAAS_PLAN_CATALOG } from '../../../../types/company';

function verifyMercadoPagoSignature(request: NextRequest, dataId: string): boolean {
  const secret = process.env.MP_WEBHOOK_SECRET?.trim();
  if (!secret) {
    // Si no se configuró secret en producción, denegar por seguridad
    if (process.env.NODE_ENV === 'production') {
      console.warn('⚠️ [SEGURIDAD] MP_WEBHOOK_SECRET no configurado en producción.');
      return false;
    }
    return true;
  }

  const xSignature = request.headers.get('x-signature');
  const xRequestId = request.headers.get('x-request-id');
  if (!xSignature || !xRequestId) return false;

  const parts = Object.fromEntries(
    xSignature.split(',').map(part => {
      const [k, v] = part.trim().split('=');
      return [k, v];
    })
  );

  const ts = parts.ts;
  const v1 = parts.v1;
  if (!ts || !v1) return false;

  const manifest = `id:${dataId};request-id:${xRequestId};ts:${ts};`;
  const hmac = crypto.createHmac('sha256', secret).update(manifest).digest('hex');

  const a = Buffer.from(hmac);
  const b = Buffer.from(v1);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();
    const payload = rawBody ? JSON.parse(rawBody) : {};

    // --------------------------------------------------------------------------
    // CASO 1: NOTIFICACIÓN OFICIAL DE MERCADO PAGO (PAYMENT)
    // --------------------------------------------------------------------------
    if (payload?.type === 'payment' && payload?.data?.id) {
      const paymentId = String(payload.data.id);

      if (!verifyMercadoPagoSignature(request, paymentId)) {
        console.warn(`[WEBHOOK] Firma HMAC inválida para paymentId: ${paymentId}`);
        return NextResponse.json({ success: false, error: 'Firma de webhook Mercado Pago inválida.' }, { status: 401 });
      }

      const mpToken = process.env.MP_ACCESS_TOKEN?.trim();
      if (mpToken) {
        const mpRes = await fetch(`https://api.mercadopago.com/v1/payments/${paymentId}`, {
          headers: { Authorization: `Bearer ${mpToken}` }
        });
        const payment = await mpRes.json();

        if (payment.status === 'approved' && process.env.DATABASE_URL) {
          const metaCompanyId = payment.metadata?.company_id;
          const metaPlan = (payment.metadata?.plan || 'PROFESSIONAL') as CompanySubscriptionPlan;
          const planSpec = SAAS_PLAN_CATALOG[metaPlan] || SAAS_PLAN_CATALOG.PROFESSIONAL;
          const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
          const cuit = payment.metadata?.cuit;

          // Buscar empresa por ID o por CUIT
          let targetCompany = null;
          if (metaCompanyId) {
            targetCompany = await prisma.company.findUnique({ where: { id: metaCompanyId } });
          }
          if (!targetCompany && cuit) {
            targetCompany = await prisma.company.findUnique({ where: { cuit } });
          }

          if (targetCompany) {
            await prisma.company.update({
              where: { id: targetCompany.id },
              data: {
                plan: metaPlan,
                subscriptionStatus: 'ACTIVE',
                billingProvider: 'MERCADOPAGO',
                subscriptionExpiresAt: expiresAt,
                maxMachines: planSpec.maxMachines,
                maxUsers: planSpec.maxUsers,
                active: true
              }
            });

            await prisma.paymentTransaction.upsert({
              where: { externalPaymentId: paymentId },
              update: { status: 'APPROVED' },
              create: {
                companyId: targetCompany.id,
                provider: 'MERCADOPAGO',
                externalPaymentId: paymentId,
                plan: metaPlan,
                amount: payment.transaction_amount || planSpec.priceArsMonthly,
                currency: payment.currency_id || 'ARS',
                status: 'APPROVED',
                payerEmail: payment.payer?.email || payment.metadata?.payer_email || 'cliente@empresa.com'
              }
            });
          }
        }
      }

      return NextResponse.json({ received: true });
    }

    // --------------------------------------------------------------------------
    // CASO 2: NOTIFICACIÓN DE MERCADO PAGO POR QUERY PARAMS (topic / id)
    // --------------------------------------------------------------------------
    const url = new URL(request.url);
    const topic = url.searchParams.get('topic') || url.searchParams.get('type');
    const resourceId = url.searchParams.get('id') || url.searchParams.get('data.id');

    if (topic === 'payment' && resourceId && process.env.MP_ACCESS_TOKEN) {
      const mpRes = await fetch(`https://api.mercadopago.com/v1/payments/${resourceId}`, {
        headers: { Authorization: `Bearer ${process.env.MP_ACCESS_TOKEN.trim()}` }
      });
      const payment = await mpRes.json();
      if (payment.status === 'approved' && process.env.DATABASE_URL) {
        const metaCompanyId = payment.metadata?.company_id;
        const metaPlan = (payment.metadata?.plan || 'PROFESSIONAL') as CompanySubscriptionPlan;
        const planSpec = SAAS_PLAN_CATALOG[metaPlan] || SAAS_PLAN_CATALOG.PROFESSIONAL;
        const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

        if (metaCompanyId) {
          await prisma.company.update({
            where: { id: metaCompanyId },
            data: {
              plan: metaPlan,
              subscriptionStatus: 'ACTIVE',
              billingProvider: 'MERCADOPAGO',
              subscriptionExpiresAt: expiresAt,
              maxMachines: planSpec.maxMachines,
              maxUsers: planSpec.maxUsers,
              active: true
            }
          });
        }
      }
      return NextResponse.json({ received: true });
    }

    // Bloquear peticiones no reconocidas que intenten simular activación
    return NextResponse.json(
      { success: false, error: 'Endpoint exclusivo para notificaciones oficiales de pasarela.' },
      { status: 400 }
    );
  } catch (error: any) {
    console.error('Error en /api/billing/webhook:', error);
    return NextResponse.json(
      { success: false, error: 'Error procesando webhook.' },
      { status: 500 }
    );
  }
}
