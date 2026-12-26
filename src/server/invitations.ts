import 'server-only'
import { z } from 'zod'
import { createAdminClient, hasAdminKey } from '@/lib/supabase/admin'
import type { InvitationPreview } from './types'

export const tokenSchema = z.string().regex(/^[A-Za-z0-9_-]{40,64}$/)

/** Vista previa con la clave secreta: la invitación no se puede leer con la sesión del navegador. */
export async function getInvitationPreview(token: string): Promise<InvitationPreview | null> {
  if (!tokenSchema.safeParse(token).success || !hasAdminKey()) return null
  const admin = createAdminClient()
  const { data, error } = await admin.rpc('invitation_preview', { p_token: token })
  if (error) {
    console.error('[invitation] preview', error.code)
    return null
  }
  return (data as InvitationPreview | null) ?? null
}
