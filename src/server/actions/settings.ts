'use server'

import { cookies } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { organizationSchema, profileSchema } from '@/lib/schemas'
import { createClient } from '@/lib/supabase/server'
import { dbErrorMessage, fail, ok, zodFieldErrors, type ActionResult } from '../errors'
import { THEME_COOKIE } from '../session'

export async function updateProfile(input: unknown): Promise<ActionResult> {
  const parsed = profileSchema.safeParse(input)
  if (!parsed.success) return fail('Revisa los datos', zodFieldErrors(parsed.error.issues))
  const supabase = await createClient()
  const { error } = await supabase.rpc('update_profile', { p: parsed.data })
  if (error) return fail(dbErrorMessage(error))
  ;(await cookies()).set(THEME_COOKIE, parsed.data.theme, {
    path: '/',
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 60 * 60 * 24 * 365,
  })
  revalidatePath('/', 'layout')
  return ok(undefined, 'Perfil guardado')
}

export async function updateOrganization(orgId: string, input: unknown): Promise<ActionResult> {
  const parsed = organizationSchema.safeParse(input)
  if (!parsed.success) return fail('Revisa los datos', zodFieldErrors(parsed.error.issues))
  const supabase = await createClient()
  const { error } = await supabase.rpc('update_organization', { p_org: orgId, p: parsed.data })
  if (error) return fail(dbErrorMessage(error))
  revalidatePath('/', 'layout')
  return ok(undefined, 'Organización guardada')
}
