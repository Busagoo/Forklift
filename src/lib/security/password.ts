// ==============================================================================
// HASHING SEGURO DE CONTRASEÑAS CON SCRYPT + TIMING-SAFE EQUAL
// Protege credenciales contra ataques de diccionario, rainbow tables y timing.
// ==============================================================================

import crypto from 'crypto';

const KEY_LENGTH = 64;

/**
 * Genera un hash seguro con salt aleatorio de 16 bytes usando scrypt.
 * Formato devuelto: `scrypt:<salt_hex>:<derived_key_hex>`
 */
export function hashPassword(plainPassword: string): string {
  if (!plainPassword || plainPassword.length < 6) {
    throw new Error('La contraseña debe tener al menos 6 caracteres.');
  }
  const salt = crypto.randomBytes(16).toString('hex');
  const derivedKey = crypto.scryptSync(plainPassword, salt, KEY_LENGTH).toString('hex');
  return `scrypt:${salt}:${derivedKey}`;
}

/**
 * Verifica una contraseña en tiempo constante (previene ataques de temporización).
 */
export function verifyPassword(plainPassword: string, storedHash: string): boolean {
  if (!plainPassword || !storedHash) return false;

  const parts = storedHash.split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt') {
    return false;
  }

  const [, salt, expectedHex] = parts;
  const expectedBuffer = Buffer.from(expectedHex, 'hex');
  const actualBuffer = crypto.scryptSync(plainPassword, salt, KEY_LENGTH);

  if (expectedBuffer.length !== actualBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuffer, actualBuffer);
}
