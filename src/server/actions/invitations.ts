'use server'

import { redirect } from 'next/navigation'
import { z } from 'zod'
import { passwordSchema } from '@/lib/schemas'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'
import { dbErrorMessage, fail, zodFieldErrors, type ActionResult } from '../errors'
import { getInvitationPreview } from '../invitations'
import type { InvitationPreview } from '../types'

async function accept(token: string, preview: InvitationPreview): Promise<ActionResult> {
  const supabase = await createClient()
  const { error } = await supabase.rpc('accept_invitation', { p_token: token })
  if (error) return fail(dbErrorMessage(error))
  redirect(preview.client ? '/portal' : '/overview')
}

const newAccountSchema = z
  .object({
    full_name: z.string().trim().min(1, 'Escribe tu nombre').max(120),
    password: passwordSchema,
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { path: ['confirm'], message: 'Las contraseñas no coinciden' })

/**
 * Persona nueva: se crea su cuenta con el correo de la invitación (nunca con uno enviado por el navegador),
 * se inicia sesión y se acepta.
 */
export async function acceptWithNewAccount(token: string, input: unknown): Promise<ActionResult> {
  const parsed = newAccountSchema.safeParse(input)
  if (!parsed.success) return fail('Revisa los datos', zodFieldErrors(parsed.error.issues))
  const preview = await getInvitationPreview(token)
  if (!preview || preview.status !== 'pending') return fail('La invitación ya no es válida')
  if (preview.user_exists) return fail('Ese correo ya tiene cuenta. Inicia sesión para aceptar')

  const admin = createAdminClient()
  const { error: createError } = await admin.auth.admin.createUser({
    email: preview.email,
    password: parsed.data.password,
    email_confirm: true,
  })
  if (createError) {
    if (createError.code === 'weak_password')
      return fail('Esa contraseña es demasiado débil o apareció en filtraciones. Elige otra')
    console.error('[invitation] createUser', createError.code)
    return fail('No se pudo crear la cuenta. Inténtalo de nuevo')
  }

  const supabase = await createClient()
  const { error: signInError } = await supabase.auth.signInWithPassword({
    email: preview.email,
    password: parsed.data.password,
  })
  if (signInError) return fail('La cuenta se creó, pero no se pudo iniciar sesión. Entra desde la pantalla de acceso')
  await supabase.rpc('update_profile', { p: { full_name: parsed.data.full_name } })
  return accept(token, preview)
}

/** Persona con cuenta: inicia sesión con el correo de la invitación y acepta. */
export async function acceptWithExistingAccount(token: string, input: unknown): Promise<ActionResult> {
  const parsed = z.object({ password: z.string().min(1, 'Escribe tu contraseña') }).safeParse(input)
  if (!parsed.success) return fail('Revisa los datos', zodFieldErrors(parsed.error.issues))
  const preview = await getInvitationPreview(token)
  if (!preview || preview.status !== 'pending') return fail('La invitación ya no es válida')
  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword({ email: preview.email, password: parsed.data.password })
  if (error) return fail(error.status === 429 ? 'Demasiados intentos. Espera unos minutos' : 'Contraseña incorrecta')
  return accept(token, preview)
}

/** Ya hay sesión con el correo correcto. */
export async function acceptAsCurrentUser(token: string): Promise<ActionResult> {
  const preview = await getInvitationPreview(token)
  if (!preview || preview.status !== 'pending') return fail('La invitación ya no es válida')
  return accept(token, preview)
}
