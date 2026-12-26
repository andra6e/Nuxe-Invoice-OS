import 'server-only'
import { createAdminClient, hasAdminKey } from '@/lib/supabase/admin'

export type LimitedOperation = 'login' | 'login_ip' | 'reset' | 'reset_ip' | 'document' | 'receipt'

/**
 * Cuenta un intento y dice si se permite. Los máximos están en la base (`allow_request`).
 * Si el contador falla se deja pasar: Supabase Auth y los permisos siguen protegiendo la operación.
 */
export async function allowRequest(kind: LimitedOperation, subject: string): Promise<boolean> {
  if (!hasAdminKey()) return true
  const { data, error } = await createAdminClient().rpc('allow_request', { p_kind: kind, p_subject: subject })
  if (error) console.error('[límites]', kind, error.code, error.message)
  return data !== false
}

export const TOO_MANY = 'Demasiados intentos. Espera unos minutos e inténtalo de nuevo'

export const tooMany = () =>
  new Response(TOO_MANY, { status: 429, headers: { 'Cache-Control': 'no-store', 'Retry-After': '600' } })
