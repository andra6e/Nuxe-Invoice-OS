import 'server-only'
import { createClient } from '@supabase/supabase-js'
import { assertPublicEnv, publicEnv } from '@/lib/env'
import type { Database } from '@/types/database'

/**
 * Cliente con la clave secreta. Se salta RLS: solo para flujos sin sesión que la base no puede
 * resolver sola (vista previa de invitaciones y alta de la cuenta invitada). Nunca llega al navegador.
 */
export function hasAdminKey() {
  return !!process.env.SUPABASE_SECRET_KEY
}

export function createAdminClient() {
  assertPublicEnv()
  const key = process.env.SUPABASE_SECRET_KEY
  if (!key) throw new Error('Falta SUPABASE_SECRET_KEY en el servidor')
  return createClient<Database>(publicEnv.supabaseUrl, key, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  })
}
