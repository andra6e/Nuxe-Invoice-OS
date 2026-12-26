'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { publicEnv } from '@/lib/env'
import { inviteSchema, memberAccessSchema } from '@/lib/schemas'
import { createClient } from '@/lib/supabase/server'
import { dbErrorMessage, fail, ok, zodFieldErrors, type ActionResult } from '../errors'

/** Crea la invitación y devuelve el enlace. El token solo existe en esta respuesta: no se guarda en claro. */
export async function createInvitation(
  orgId: string,
  input: unknown,
): Promise<ActionResult<{ link: string; email: string; expires_at: string }>> {
  const parsed = inviteSchema.safeParse(input)
  if (!parsed.success) return fail('Revisa los datos', zodFieldErrors(parsed.error.issues))
  if (!z.uuid().safeParse(orgId).success) return fail('Recarga la página e inténtalo de nuevo')
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('create_invitation', { p: { ...parsed.data, organization_id: orgId } })
  if (error) return fail(dbErrorMessage(error))
  const res = data as { token: string; email: string; expires_at: string }
  revalidatePath('/settings/members')
  return ok({ link: `${publicEnv.siteUrl}/invitacion/${res.token}`, email: res.email, expires_at: res.expires_at })
}

export async function revokeInvitation(invitationId: string): Promise<ActionResult> {
  if (!z.uuid().safeParse(invitationId).success) return fail('Esa invitación ya no existe')
  const supabase = await createClient()
  const { error } = await supabase.rpc('revoke_invitation', { p_id: invitationId })
  if (error) return fail(dbErrorMessage(error))
  revalidatePath('/settings/members')
  return ok(undefined, 'Invitación revocada')
}

export async function updateMemberAccess(orgId: string, input: unknown): Promise<ActionResult> {
  const parsed = memberAccessSchema.safeParse(input)
  if (!parsed.success) return fail('Revisa los datos', zodFieldErrors(parsed.error.issues))
  if (parsed.data.businesses.length === 0 && parsed.data.status === 'active') {
    return fail('Asigna al menos un negocio o suspende el acceso')
  }
  const supabase = await createClient()
  const { error } = await supabase.rpc('update_member_access', { p: { ...parsed.data, organization_id: orgId } })
  if (error) return fail(dbErrorMessage(error))
  revalidatePath('/settings/members')
  return ok(undefined, parsed.data.status === 'suspended' ? 'Acceso suspendido' : 'Acceso actualizado')
}
