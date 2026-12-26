import 'server-only'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { assertPublicEnv, publicEnv } from '@/lib/env'
import type { Database } from '@/types/database'
import { sessionCookieOptions } from './cookies'

/** Cliente con la sesión del usuario (cookies). Respeta RLS: es el cliente normal del servidor. */
export async function createClient() {
  assertPublicEnv()
  const cookieStore = await cookies()
  return createServerClient<Database>(publicEnv.supabaseUrl, publicEnv.supabasePublishableKey, {
    cookieOptions: sessionCookieOptions,
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options))
        } catch {
          // Llamado desde un Server Component: el proxy ya refresca la sesión.
        }
      },
    },
  })
}
