'use server'

import { revalidatePath } from 'next/cache'
import { exchangeRateSchema } from '@/lib/schemas'
import { createClient } from '@/lib/supabase/server'
import { dbErrorMessage, fail, ok, zodFieldErrors, type ActionResult } from '../errors'

/** Registra una tasa manual. Sobrescribir crea una fila nueva que apunta a la anterior; nada se edita. */
export async function setExchangeRate(orgId: string, input: unknown): Promise<ActionResult> {
  const parsed = exchangeRateSchema.safeParse(input)
  if (!parsed.success) return fail('Revisa los datos', zodFieldErrors(parsed.error.issues))
  const supabase = await createClient()
  const { error } = await supabase.rpc('set_exchange_rate', { p: { ...parsed.data, organization_id: orgId } })
  if (error) return fail(dbErrorMessage(error))
  revalidatePath('/settings/currencies')
  return ok(undefined, parsed.data.overrides_id ? 'Tasa sobrescrita' : 'Tasa registrada')
}
