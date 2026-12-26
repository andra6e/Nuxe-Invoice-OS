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
  // La conversión de los reportes depende de las tasas.
  revalidatePath('/', 'layout')
  return ok(undefined, parsed.data.overrides_id ? 'Tasa sobrescrita' : 'Tasa registrada')
}

/** Qué operaciones cambiarían de conversión en los reportes. Se enseña antes de guardar la tasa. */
export async function previewRateImpact(
  orgId: string,
  input: { base: string; quote: string; effective_date: string; overrides_id: string | null },
): Promise<{ currency: string; changes: number; gains: number } | null> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('preview_rate_impact', { p: { ...input, organization_id: orgId } })
  return error ? null : (data as unknown as { currency: string; changes: number; gains: number })
}
