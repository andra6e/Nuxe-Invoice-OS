'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { publicEnv } from '@/lib/env'
import { loginSchema, newPasswordSchema, recoverSchema, safeNext } from '@/lib/schemas'
import { createClient } from '@/lib/supabase/server'
import { fail, ok, zodFieldErrors, type ActionResult } from '../errors'
import { clientIp } from '../client-ip'
import { allowRequest, TOO_MANY } from '../rate-limit'
import { ORG_COOKIE, SCOPE_COOKIE, THEME_COOKIE } from '../session'

export async function signIn(input: unknown, next?: string): Promise<ActionResult> {
  const parsed = loginSchema.safeParse(input)
  if (!parsed.success) return fail('Revisa los datos', zodFieldErrors(parsed.error.issues))
  const ip = await clientIp()
  const allowed = await Promise.all([allowRequest('login', `${parsed.data.email}|${ip}`), allowRequest('login_ip', ip)])
  if (allowed.includes(false)) return fail(TOO_MANY)
  const supabase = await createClient()
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data)
  if (error) {
    if (error.status === 429) return fail('Demasiados intentos. Espera unos minutos')
    // Mismo mensaje para correo inexistente y contraseña incorrecta: no se revela qué cuentas existen.
    return fail('Correo o contraseña incorrectos')
  }
  // El tema elegido viaja con la cuenta: en un dispositivo nuevo se aplica al entrar.
  const { data: profile } = await supabase.from('profiles').select('theme').eq('id', data.user.id).maybeSingle()
  if (profile) {
    ;(await cookies()).set(THEME_COOKIE, profile.theme, {
      path: '/',
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 60 * 60 * 24 * 365,
    })
  }
  redirect(safeNext(next))
}

export async function signOut() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  // El tema se conserva; la organización y el negocio elegidos, no. El resto lo limpia /login (PrivateDataCleaner).
  const store = await cookies()
  store.delete(ORG_COOKIE)
  store.delete(SCOPE_COOKIE)
  redirect('/login')
}

/** Siempre responde lo mismo, exista o no la cuenta. */
export async function requestPasswordReset(input: unknown): Promise<ActionResult> {
  const parsed = recoverSchema.safeParse(input)
  if (!parsed.success) return fail('Revisa los datos', zodFieldErrors(parsed.error.issues))
  const allowed = await Promise.all([
    allowRequest('reset', parsed.data.email),
    allowRequest('reset_ip', await clientIp()),
  ])
  if (allowed.includes(false)) return fail(TOO_MANY)
  const supabase = await createClient()
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${publicEnv.siteUrl}/auth/callback?next=/restablecer`,
  })
  if (error?.status === 429) return fail('Demasiados intentos. Espera unos minutos')
  if (error) console.error('[auth] reset', error.status, error.message)
  return ok(undefined, 'Si el correo tiene una cuenta, te llegará un enlace para crear una contraseña nueva')
}

export async function updatePassword(input: unknown): Promise<ActionResult> {
  const parsed = newPasswordSchema.safeParse(input)
  if (!parsed.success) return fail('Revisa los datos', zodFieldErrors(parsed.error.issues))
  const supabase = await createClient()
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password })
  if (error) {
    if (error.code === 'same_password') return fail('La contraseña nueva debe ser distinta de la anterior')
    if (error.code === 'weak_password')
      return fail('Esa contraseña es demasiado débil o apareció en filtraciones. Elige otra')
    return fail('No se pudo cambiar la contraseña. Pide otro enlace e inténtalo de nuevo')
  }
  redirect('/overview')
}

/** Cambio de contraseña desde el perfil (con sesión). */
export async function changePassword(input: unknown): Promise<ActionResult> {
  const parsed = newPasswordSchema.safeParse(input)
  if (!parsed.success) return fail('Revisa los datos', zodFieldErrors(parsed.error.issues))
  const supabase = await createClient()
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password })
  if (error) {
    if (error.code === 'same_password') return fail('La contraseña nueva debe ser distinta de la actual')
    if (error.code === 'weak_password')
      return fail('Esa contraseña es demasiado débil o apareció en filtraciones. Elige otra')
    if (error.code === 'reauthentication_needed')
      return fail('Por seguridad, cierra sesión y usa «Olvidé mi contraseña»')
    return fail('No se pudo cambiar la contraseña. Inténtalo de nuevo')
  }
  return ok(undefined, 'Contraseña actualizada')
}
