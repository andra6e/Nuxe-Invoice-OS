'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { businessSchema, businessSettingsSchema } from '@/lib/schemas'
import { createClient } from '@/lib/supabase/server'
import type { Business } from '../types'
import { dbErrorMessage, fail, ok, zodFieldErrors, type ActionResult } from '../errors'

/** Crea un negocio. La clave de idempotencia evita duplicados si el formulario se envía dos veces. */
export async function createBusiness(
  orgId: string,
  idempotencyKey: string,
  input: unknown,
): Promise<ActionResult<Business>> {
  const parsed = businessSchema.safeParse(input)
  if (!parsed.success) return fail('Revisa los datos', zodFieldErrors(parsed.error.issues))
  if (!z.uuid().safeParse(orgId).success || !z.uuid().safeParse(idempotencyKey).success)
    return fail('Recarga la página e inténtalo de nuevo')
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('save_business', {
    p: { ...parsed.data, organization_id: orgId, idempotency_key: idempotencyKey },
  })
  if (error) return fail(dbErrorMessage(error))
  revalidatePath('/', 'layout')
  return ok(data as unknown as Business, 'Negocio creado')
}

export async function updateBusiness(businessId: string, input: unknown): Promise<ActionResult<Business>> {
  const parsed = businessSettingsSchema.safeParse(input)
  if (!parsed.success) return fail('Revisa los datos', zodFieldErrors(parsed.error.issues))
  if (!z.uuid().safeParse(businessId).success) return fail('Ese negocio ya no existe')
  const payload = {
    ...parsed.data,
    id: businessId,
    payment_instructions: parsed.data.payment_instructions.map((m) => ({
      title: m.title,
      lines: m.lines.map((l) => l.trim()).filter(Boolean),
    })),
  }
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('save_business', { p: payload })
  if (error) return fail(dbErrorMessage(error))
  revalidatePath('/', 'layout')
  return ok(data as unknown as Business, 'Cambios guardados')
}
