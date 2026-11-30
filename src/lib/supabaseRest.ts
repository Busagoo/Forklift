// ==============================================================================
// CLIENTE LIGERO SUPABASE REST API PARA CLOUDFLARE WORKERS / OPENNEXT
// Funciona 100% sobre HTTPS (sin conexiones TCP ni IPv6) usando SUPABASE_SERVICE_ROLE_KEY
// Criptografía de contraseñas: PBKDF2-HMAC-SHA256 (100.000 iteraciones) + timing-safe equal
// ==============================================================================

import nodeCrypto from 'crypto';

const DEFAULT_SUPABASE_URL = 'https://yyizqbprykphufietpvt.supabase.co';
const PBKDF2_ITERATIONS = 100_000;
const KEY_LENGTH_BYTES = 32;

export function timingSafeCompare(a: string, b: string): boolean {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  try {
    const bufA = Buffer.from(a, 'utf8');
    const bufB = Buffer.from(b, 'utf8');
    if (bufA.length !== bufB.length) return false;
    if (nodeCrypto?.timingSafeEqual) {
      return nodeCrypto.timingSafeEqual(bufA, bufB);
    }
  } catch {
    // Continuar con comparación en tiempo constante en JS
  }

  if (a.length !== b.length) return false;
  let result = 0;
  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return result === 0;
}

export async function supabaseRest(path: string, init: RequestInit = {}) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!key) return null;

  const baseUrl = (process.env.SUPABASE_URL || DEFAULT_SUPABASE_URL).replace(/\/$/, '');
  const res = await fetch(`${baseUrl}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
      ...(init.headers || {})
    }
  });

  const text = await res.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  return { ok: res.ok, status: res.status, data };
}

/**
 * Genera un hash seguro para la contraseña usando PBKDF2 (HMAC-SHA256, 100.000 iteraciones)
 * con salt criptográfico aleatorio de 16 bytes.
 * Cumple con OWASP ASVS v4.0 / NIST SP 800-63B.
 */
export async function hashPasswordSha256(password: string): Promise<string> {
  const saltBytes = new Uint8Array(16);
  crypto.getRandomValues(saltBytes);
  const saltHex = Array.from(saltBytes)
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');

  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );

  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256'
    },
    keyMaterial,
    KEY_LENGTH_BYTES * 8
  );

  const hashHex = Array.from(new Uint8Array(derivedBits))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');

  return `pbkdf2:${PBKDF2_ITERATIONS}:${saltHex}:${hashHex}`;
}

/**
 * Verifica contraseñas contra hashes PBKDF2, scrypt o legacy SHA-256
 * empleando comparación en tiempo constante (resistente a timing side-channel attacks).
 */
export async function verifyPasswordSha256(password: string, stored: string): Promise<boolean> {
  if (!password || !stored) return false;

  // 1. Formato moderno PBKDF2: `pbkdf2:<iterations>:<saltHex>:<hashHex>`
  if (stored.startsWith('pbkdf2:')) {
    const parts = stored.split(':');
    if (parts.length !== 4) return false;
    const iterations = parseInt(parts[1], 10);
    const saltHex = parts[2];
    const expectedHashHex = parts[3];
    if (!iterations || !saltHex || !expectedHashHex || saltHex.length % 2 !== 0) return false;

    const saltBytes = new Uint8Array(saltHex.length / 2);
    for (let i = 0; i < saltHex.length; i += 2) {
      saltBytes[i / 2] = parseInt(saltHex.substring(i, i + 2), 16);
    }

    const encoder = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey(
      'raw',
      encoder.encode(password),
      { name: 'PBKDF2' },
      false,
      ['deriveBits']
    );

    const derivedBits = await crypto.subtle.deriveBits(
      {
        name: 'PBKDF2',
        salt: saltBytes,
        iterations,
        hash: 'SHA-256'
      },
      keyMaterial,
      KEY_LENGTH_BYTES * 8
    );

    const actualHashHex = Array.from(new Uint8Array(derivedBits))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');

    return timingSafeCompare(actualHashHex, expectedHashHex);
  }

  // 2. Formato scrypt: `scrypt:<salt>:<hash>`
  if (stored.startsWith('scrypt:')) {
    try {
      const { verifyPassword } = await import('./security/password');
      return verifyPassword(password, stored);
    } catch {
      return false;
    }
  }

  // 3. Formato legacy SHA-256 de una ronda: `<saltHex>:<hashHex>`
  const parts = stored.split(':');
  if (parts.length === 2) {
    const [salt, expectedHash] = parts;
    if (!salt || !expectedHash) return false;
    const encoder = new TextEncoder();
    const digest = await crypto.subtle.digest('SHA-256', encoder.encode(`${salt}:${password}`));
    const actualHash = Array.from(new Uint8Array(digest))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
    return timingSafeCompare(actualHash, expectedHash);
  }

  return false;
}
