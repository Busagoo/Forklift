// ==============================================================================
// TOKEN DE INVITACIÓN DE EMPLEADO (HMAC-SHA256, compatible con Cloudflare Workers)
// ==============================================================================

export interface EmployeeInvitePayload {
  userId: string;
  email: string;
  companyId: string;
  companyName: string;
  name: string;
  exp: number;
}

function toBase64Url(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(b64: string): string {
  const padded = b64.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64.length + 3) % 4);
  const bin = atob(padded);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

function getInviteSecret(): string {
  const secret =
    process.env.SESSION_SECRET ||
    process.env.RESEND_API_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (secret && secret.length >= 16) {
    return secret;
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('⚠️ [CRITICAL] Clave de firma para invite token no configurada en entorno productivo.');
  }
  return 'forklift-invite-secret';
}

async function hmacHex(data: string): Promise<string> {
  const secret = getInviteSecret();
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBuf = await crypto.subtle.sign('HMAC', key, enc.encode(data));
  return Array.from(new Uint8Array(sigBuf))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function signEmployeeInviteToken(payload: EmployeeInvitePayload): Promise<string> {
  const encoded = toBase64Url(JSON.stringify(payload));
  const sig = await hmacHex(encoded);
  return `${encoded}.${sig}`;
}

export async function verifyEmployeeInviteToken(token: string): Promise<EmployeeInvitePayload | null> {
  if (!token || !token.includes('.')) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = await hmacHex(encoded);
  if (sig !== expectedSig) return null;

  try {
    const parsed = JSON.parse(fromBase64Url(encoded)) as EmployeeInvitePayload;
    if (!parsed?.userId || !parsed?.email || !parsed?.exp) return null;
    if (Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}
