// ==============================================================================
// GET /api/billing/verify
// Verifica estado real de pago / suscripción en la API oficial de Mercado Pago
// ==============================================================================

import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const paymentId = searchParams.get('payment_id') || searchParams.get('collection_id');
  const preapprovalId = searchParams.get('preapproval_id');
  const externalReference = searchParams.get('external_reference')?.trim();

  if (!paymentId && !preapprovalId && !externalReference) {
    return NextResponse.json({ approved: false, error: 'ID de pago o referencia faltante.' }, { status: 400 });
  }

  if (paymentId && !/^\d+$/.test(paymentId)) {
    return NextResponse.json({ approved: false, error: 'ID de pago inválido o faltante.' }, { status: 400 });
  }

  const mpAccessToken = process.env.MP_ACCESS_TOKEN?.trim();
  if (!mpAccessToken) {
    return NextResponse.json({ approved: false, error: 'MP_ACCESS_TOKEN no configurado.' }, { status: 500 });
  }

  try {
    if (preapprovalId) {
      const preRes = await fetch(`https://api.mercadopago.com/preapproval/${encodeURIComponent(preapprovalId)}`, {
        headers: { Authorization: `Bearer ${mpAccessToken}` }
      });
      const pre: any = await preRes.json();
      if (preRes.ok && (pre.status === 'authorized' || pre.status === 'active')) {
        return NextResponse.json({
          approved: true,
          status: pre.status,
          billingMode: 'AUTO_RECURRING',
          preapprovalId: pre.id,
          externalReference: pre.external_reference || null
        });
      }
    }

    if (paymentId) {
      const mpRes = await fetch(`https://api.mercadopago.com/v1/payments/${paymentId}`, {
        headers: { Authorization: `Bearer ${mpAccessToken}` }
      });
      const payment: any = await mpRes.json();
      if (!mpRes.ok) {
        return NextResponse.json({ approved: false, error: 'No se pudo consultar el pago en Mercado Pago.' }, { status: 404 });
      }
      return NextResponse.json({
        approved: payment.status === 'approved',
        status: payment.status,
        paymentId: payment.id,
        externalReference: payment.external_reference || null,
        plan: payment.metadata?.plan || null
      });
    }

    if (externalReference) {
      const searchRes = await fetch(
        `https://api.mercadopago.com/v1/payments/search?external_reference=${encodeURIComponent(
          externalReference
        )}&sort=date_created&criteria=desc&limit=5`,
        { headers: { Authorization: `Bearer ${mpAccessToken}` } }
      );
      const searchData: any = await searchRes.json();
      const results: any[] = Array.isArray(searchData?.results) ? searchData.results : [];
      const approvedPayment = results.find(p => p.status === 'approved');
      if (approvedPayment) {
        return NextResponse.json({
          approved: true,
          status: 'approved',
          paymentId: approvedPayment.id,
          externalReference: approvedPayment.external_reference || externalReference,
          plan: approvedPayment.metadata?.plan || null
        });
      }

      const preSearchRes = await fetch(
        `https://api.mercadopago.com/preapproval/search?external_reference=${encodeURIComponent(externalReference)}`,
        { headers: { Authorization: `Bearer ${mpAccessToken}` } }
      );
      const preSearchData: any = await preSearchRes.json();
      const preResults: any[] = Array.isArray(preSearchData?.results) ? preSearchData.results : [];
      const activePre = preResults.find(p => p.status === 'authorized' || p.status === 'active');
      if (activePre) {
        return NextResponse.json({
          approved: true,
          status: activePre.status,
          billingMode: 'AUTO_RECURRING',
          preapprovalId: activePre.id,
          externalReference: activePre.external_reference || externalReference
        });
      }
    }

    return NextResponse.json({ approved: false, status: 'pending' });
  } catch {
    return NextResponse.json({ approved: false, error: 'Error verificando pago en Mercado Pago.' }, { status: 502 });
  }
}
