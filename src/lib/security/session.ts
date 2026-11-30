// ==============================================================================
// SESIONES CRIPTOGRÁFICAS FIRMADAS (HMAC-SHA256) EN COOKIES HTTP-ONLY
// Impide falsificación de roles, companyId o estado de pago desde el cliente.
// ==============================================================================

import crypto from 'crypto';
import { UserRole } from '../../types/gmao';
import { SubscriptionStatus } from '../../types/company';

export const SESSION_COOKIE_NAME = 'fgmao_session_v1';
const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 horas por turno extendido

export interface SessionPayload {
  userId: string;
  email: string;
  name: string;
  role: UserRole;
  companyId?: string;
  subscriptionStatus: SubscriptionStatus;
  authProvider: 'GOOGLE' | 'CREDENTIALS';
  iat: number;
  exp: number;
}

function getSigningSecret(): string {
  const secret = process.env.SESSION_SECRET || process.env.NEXTAUTH_SECRET;
  if (secret && secret.length >= 16) {
    return secret;
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('⚠️ [CRITICAL] SESSION_SECRET no configurado en entorno productivo.');
  }
  return 'forklift-gmao-dev-hmac-secret-key-2026-change-in-prod';
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function base64UrlDecode(input: string): string {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (input.length % 4)) % 4);
  return Buffer.from(padded, 'base64').toString('utf8');
}

/**
 * Firma un payload de sesión con HMAC-SHA256.
 */
export function signSessionToken(
  data: Omit<SessionPayload, 'iat' | 'exp'>,
  ttlSeconds: number = SESSION_TTL_SECONDS
): string {
  const now = Math.floor(Date.now() / 1000);
  const fullPayload: SessionPayload = {
    ...data,
    iat: now,
    exp: now + ttlSeconds
  };

  const headerB64 = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payloadB64 = base64UrlEncode(JSON.stringify(fullPayload));
  const unsigned = `${headerB64}.${payloadB64}`;

  const signature = crypto
    .createHmac('sha256', getSigningSecret())
    .update(unsigned)
    .digest();

  return `${unsigned}.${base64UrlEncode(signature)}`;
}

/**
 * Verifica la firma criptográfica y vigencia de un token de sesión.
 */
export function verifySessionToken(token?: string | null): SessionPayload | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  const [headerB64, payloadB64, sigB64] = parts;
  const unsigned = `${headerB64}.${payloadB64}`;

  const expectedSig = base64UrlEncode(
    crypto.createHmac('sha256', getSigningSecret()).update(unsigned).digest()
  );

  const a = Buffer.from(sigB64);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const parsed = JSON.parse(base64UrlDecode(payloadB64)) as SessionPayload;
    const now = Math.floor(Date.now() / 1000);
    if (!parsed.exp || parsed.exp < now) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function getSessionCookieOptions() {
  const isProd = process.env.NODE_ENV === 'production';
  return {
    name: SESSION_COOKIE_NAME,
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: isProd,
    path: '/',
    maxAge: SESSION_TTL_SECONDS
  };
}
