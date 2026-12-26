import type { CookieOptionsWithName } from '@supabase/ssr'

/** La sesión solo la lee el servidor: con httpOnly, un script inyectado en la página no puede copiarla. */
export const sessionCookieOptions: CookieOptionsWithName = {
  path: '/',
  sameSite: 'lax',
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
}
