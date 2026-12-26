'use server'

import { cookies } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { themeSchema } from '@/lib/schemas'
import { createClient } from '@/lib/supabase/server'
import { getMe, ORG_COOKIE, SCOPE_COOKIE, THEME_COOKIE } from '../session'

const YEAR = 60 * 60 * 24 * 365
const cookieOpts = {
  path: '/',
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production',
  maxAge: YEAR,
}

/** Negocio activo del selector, o «all» para la vista consolidada. Solo se acepta un negocio visible. */
export async function setScope(businessId: string) {
  const me = await getMe()
  if (!me) return
  const store = await cookies()
  if (businessId === 'all' || !me.businesses.some((b) => b.id === businessId)) store.delete(SCOPE_COOKIE)
  else store.set(SCOPE_COOKIE, businessId, cookieOpts)
  revalidatePath('/', 'layout')
}

export async function setOrganization(orgId: string) {
  const me = await getMe()
  if (!me || !me.organizations.some((o) => o.id === orgId)) return
  const store = await cookies()
  store.set(ORG_COOKIE, orgId, cookieOpts)
  store.delete(SCOPE_COOKIE)
  revalidatePath('/', 'layout')
}

/** Guarda el tema en una cookie (para pintar sin parpadeo) y en el perfil (para otros dispositivos). */
export async function setTheme(theme: string) {
  const parsed = themeSchema.safeParse(theme)
  if (!parsed.success) return
  const store = await cookies()
  store.set(THEME_COOKIE, parsed.data, { ...cookieOpts, httpOnly: false })
  const supabase = await createClient()
  await supabase.rpc('update_profile', { p: { theme: parsed.data } })
  revalidatePath('/', 'layout')
}
