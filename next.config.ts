import type { NextConfig } from 'next'

const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  // Los navegadores la ignoran por HTTP: en local no cambia nada.
  { key: 'Strict-Transport-Security', value: 'max-age=63072000' },
]

const secretUrlHeaders = [
  { key: 'Referrer-Policy', value: 'no-referrer' },
  { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
]

// El binario de Chromium no se detecta al empaquetar: hay que incluirlo en las rutas que generan archivos.
const chromium = ['./node_modules/@sparticuz/chromium/bin/**', './public/fonts/inter-latin.woff2']

export default {
  poweredByHeader: false,
  turbopack: { root: import.meta.dirname },
  // Las importaciones se envían como filas ya leídas; Vercel corta en 4.5 MB.
  experimental: { serverActions: { bodySizeLimit: '4mb' } },
  outputFileTracingIncludes: {
    '/invoices/*/document': chromium,
    '/f/*/document': chromium,
    '/portal/invoices/*/document': chromium,
  },
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      // Invitaciones y facturas compartidas llevan un secreto en la URL:
      // que no salga por Referer ni llegue a buscadores.
      { source: '/invitacion/:path*', headers: secretUrlHeaders },
      { source: '/f/:path*', headers: secretUrlHeaders },
      // El service worker se revisa en cada visita: una versión vieja no puede quedarse instalada.
      { source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' }] },
      // La fuente del documento se pide desde un iframe aislado (origen opaco para algunos navegadores).
      { source: '/fonts/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
    ]
  },
} satisfies NextConfig
