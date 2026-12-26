import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { publicEnv } from '@/lib/env'
import type { Database } from '@/types/database'
import { contentSecurityPolicy } from '../csp'
import { sessionCookieOptions } from './cookies'

/** Rutas que se ven sin sesión. Todo lo demás exige iniciar sesión. */
const PUBLIC_EXACT = ['/login', '/recuperar']
const PUBLIC_PREFIXES = ['/auth/', '/invitacion/', '/f/', '/.well-known/', '/api/cron/']

export function isPublicPath(pathname: string) {
  return (
    PUBLIC_EXACT.includes(pathname) || PUBLIC_PREFIXES.some((p) => pathname.startsWith(p) && pathname.length > p.length)
  )
}

/** Refresca la sesión en cada petición y redirige a /login si hace falta. */
export async function updateSession(request: NextRequest) {
  const csp = contentSecurityPolicy(btoa(crypto.randomUUID()), {
    dev: process.env.NODE_ENV === 'development',
    https: request.nextUrl.protocol === 'https:',
  })
  // Next lee el nonce de la cabecera de la petición; el navegador, la política de la respuesta.
  const proceed = () => {
    const headers = new Headers(request.headers)
    headers.set('Content-Security-Policy', csp)
    const next = NextResponse.next({ request: { headers } })
    next.headers.set('Content-Security-Policy', csp)
    return next
  }
  let response = proceed()

  if (!publicEnv.supabaseUrl || !publicEnv.supabasePublishableKey) return response

  const supabase = createServerClient<Database>(publicEnv.supabaseUrl, publicEnv.supabasePublishableKey, {
    cookieOptions: sessionCookieOptions,
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
        response = proceed()
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
        Object.entries(headers ?? {}).forEach(([key, value]) => response.headers.set(key, value))
      },
    },
  })

  // getClaims valida la firma del JWT; no se confía en la cookie sin verificar.
  const { data } = await supabase.auth.getClaims()
  const signedIn = !!data?.claims?.sub
  const { pathname, search } = request.nextUrl

  if (!signedIn && !isPublicPath(pathname)) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    url.search = ''
    if (pathname !== '/') url.searchParams.set('next', pathname + search)
    return withCookies(NextResponse.redirect(url), response)
  }

  if (signedIn && (pathname === '/login' || pathname === '/recuperar')) {
    const url = request.nextUrl.clone()
    url.pathname = '/overview'
    url.search = ''
    return withCookies(NextResponse.redirect(url), response)
  }

  return response
}

function withCookies(target: NextResponse, source: NextResponse) {
  source.cookies.getAll().forEach((c) => target.cookies.set(c))
  return target
}
