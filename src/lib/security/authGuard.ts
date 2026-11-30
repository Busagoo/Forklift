// ==============================================================================
// GUARDIA DE AUTORIZACIÓN PARA ENDPOINTS API (RBAC + TENANT ISOLATION + PAYWALL)
// Extrae identidad y empresa únicamente desde la cookie HMAC firmada del servidor.
// ==============================================================================

import { NextRequest, NextResponse } from 'next/server';
import { SESSION_COOKIE_NAME, SessionPayload, verifySessionToken } from './session';
import { UserRole } from '../../types/gmao';

export interface AuthGuardOptions {
  allowedRoles?: UserRole[];
  requireActiveSubscription?: boolean;
  allowHybridClientFallback?: boolean;
}

export interface GuardResult {
  authorized: boolean;
  session: SessionPayload | null;
  companyId?: string;
  errorResponse?: NextResponse;
}

export function guardApiRequest(
  request: NextRequest,
  options: AuthGuardOptions = {}
): GuardResult {
  const {
    allowedRoles,
    requireActiveSubscription = true,
    allowHybridClientFallback = false
  } = options;

  const cookieToken = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(cookieToken);

  if (!session) {
    if (allowHybridClientFallback) {
      // Solo si fue explícitamente habilitado en las opciones de testing
      const fallbackCompanyId = request.headers.get('x-company-id') || undefined;
      return {
        authorized: true,
        session: null,
        companyId: fallbackCompanyId
      };
    }

    return {
      authorized: false,
      session: null,
      errorResponse: NextResponse.json(
        { success: false, error: 'Sesión no autenticada o expirada. Inicie sesión nuevamente.' },
        { status: 401 }
      )
    };
  }

  // Verificar rol autorizado (RBAC)
  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(session.role)) {
    return {
      authorized: false,
      session,
      errorResponse: NextResponse.json(
        { success: false, error: `Acceso denegado: el rol ${session.role} no tiene permisos para esta operación.` },
        { status: 403 }
      )
    };
  }

  // Verificar Paywall (Suscripción activa obligatoria, salvo SuperAdmin)
  if (
    requireActiveSubscription &&
    session.role !== 'SUPERADMIN' &&
    session.subscriptionStatus !== 'ACTIVE' &&
    session.subscriptionStatus !== 'TRIALING'
  ) {
    return {
      authorized: false,
      session,
      errorResponse: NextResponse.json(
        {
          success: false,
          code: 'SUBSCRIPTION_REQUIRED',
          error: 'Suscripción inactiva o impaga. Regularice el abono de su empresa para operar.'
        },
        { status: 402 }
      )
    };
  }

  // Aislamiento Multi-Tenant estricto: nunca confiar en x-company-id si no es SUPERADMIN
  const resolvedCompanyId =
    session.role === 'SUPERADMIN'
      ? request.headers.get('x-company-id') || session.companyId
      : session.companyId;

  return {
    authorized: true,
    session,
    companyId: resolvedCompanyId
  };
}
