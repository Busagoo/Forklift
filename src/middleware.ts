// ==============================================================================
// NEXT.JS MIDDLEWARE DE SEGURIDAD GLOBAL
// Inyecta cabeceras HTTP defensivas contra XSS, Clickjacking y MIME sniffing.
// ==============================================================================

import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const response = NextResponse.next();

  // Content Security Policy defensiva (OWASP / ECC)
  const cspHeader = `
    default-src 'self';
    script-src 'self' 'unsafe-eval' 'unsafe-inline' https://accounts.google.com https://sdk.mercadopago.com;
    style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://accounts.google.com;
    img-src 'self' data: blob: https:;
    font-src 'self' data: https://fonts.gstatic.com;
    connect-src 'self' https://*.supabase.co https://api.mercadopago.com https://api.stripe.com https://accounts.google.com;
    frame-src 'self' https://accounts.google.com https://*.mercadopago.com;
    object-src 'none';
    base-uri 'self';
  `.replace(/\s{2,}/g, ' ').trim();
  response.headers.set('Content-Security-Policy', cspHeader);

  // Protección contra Clickjacking (impide embeber la app en iframes maliciosos)
  response.headers.set('X-Frame-Options', 'DENY');

  // Protección contra MIME-type sniffing
  response.headers.set('X-Content-Type-Options', 'nosniff');

  // Control estricto de Referrer para no filtrar tokens en URLs
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');

  // Restringir permisos de hardware: cámara permitida solo para el mismo origen (QR / fotos)
  response.headers.set('Permissions-Policy', 'camera=(self), microphone=(), geolocation=(), payment=(self)');

  // Protección XSS básica para navegadores legacy
  response.headers.set('X-XSS-Protection', '1; mode=block');

  // HSTS en producción con HTTPS
  if (process.env.NODE_ENV === 'production') {
    response.headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }

  return response;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|icons/|sw.js|manifest.json).*)'
  ]
};
