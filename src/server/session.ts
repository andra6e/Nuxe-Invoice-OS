import 'server-only'
import { cache } from 'react'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import type { Business, Me, Organization } from './types'

export const ORG_COOKIE = 'sf_org'
export const SCOPE_COOKIE = 'sf_scope'
export const THEME_COOKIE = 'sf_theme'

/** Perfil, organizaciones, negocios y permisos del usuario. Una sola llamada por petición. */
export const getMe = cache(async (): Promise<Me | null> => {
  const supabase = await createClient()
  const { data: claims } = await supabase.auth.getClaims()
  if (!claims?.claims?.sub) return null
  const { data, error } = await supabase.rpc('me')
  if (error) {
    if (error.code === '42501') return null
    throw new Error(`No se pudo cargar la sesión: ${error.message}`)
  }
  return data as unknown as Me
})

export type AppContext = {
  me: Me
  org: Organization
  /** Negocios de la organización activa que el usuario puede ver. */
  businesses: Business[]
  /** Negocio elegido en el selector, o null si es la vista consolidada. */
  scope: Business | null
}

/**
 * Contexto de la aplicación autenticada. Redirige a /login sin sesión.
 * Devuelve null si el usuario no pertenece a ninguna organización activa.
 */
export const getAppContext = cache(async (): Promise<AppContext | null> => {
  const me = await getMe()
  if (!me) redirect('/login')
  if (me.organizations.length === 0) return null

  const store = await cookies()
  const orgId = store.get(ORG_COOKIE)?.value
  const org = me.organizations.find((o) => o.id === orgId) ?? me.organizations[0]!
  const businesses = me.businesses.filter((b) => b.organization_id === org.id)
  const scopeId = store.get(SCOPE_COOKIE)?.value
  const scope = businesses.find((b) => b.id === scopeId) ?? null
  return { me, org, businesses, scope }
})

export async function requireAppContext(): Promise<AppContext> {
  const ctx = await getAppContext()
  if (!ctx) redirect((await getMe())?.portal ? '/portal' : '/sin-acceso')
  return ctx
}

/** Contexto del portal: una cuenta con acceso de cliente. El resto vuelve a su sitio. */
export async function requirePortal(): Promise<Me> {
  const me = await getMe()
  if (!me) redirect('/login')
  if (!me.portal) redirect(me.organizations.length > 0 ? '/overview' : '/sin-acceso')
  return me
}
