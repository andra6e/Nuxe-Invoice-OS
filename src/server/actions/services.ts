'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { serviceSchema } from '@/lib/schemas'
import { createClient } from '@/lib/supabase/server'
import type { Service } from '../types'
import { dbErrorMessage, fail, ok, zodFieldErrors, type ActionResult } from '../errors'

const uuid = z.uuid()

/** Sin permiso para ver precios, el formulario no los muestra: entonces no se envían y la base los conserva. */
function payload(data: z.infer<typeof serviceSchema>, includePrice: boolean) {
  if (includePrice) return data
  const rest: Partial<typeof data> = { ...data }
  delete rest.default_price
  delete rest.currency
  return rest
}

export async function createService(
  businessId: string,
  idempotencyKey: string,
  input: unknown,
  includePrice = true,
): Promise<ActionResult<Service>> {
  const parsed = serviceSchema.safeParse(input)
  if (!parsed.success) return fail('Revisa los datos', zodFieldErrors(parsed.error.issues))
  if (!uuid.safeParse(businessId).success || !uuid.safeParse(idempotencyKey).success)
    return fail('Recarga la página e inténtalo de nuevo')
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('save_service', {
    p: { ...payload(parsed.data, includePrice), business_id: businessId, idempotency_key: idempotencyKey },
  })
  if (error) return fail(dbErrorMessage(error))
  revalidatePath('/services')
  return ok(data as unknown as Service, 'Servicio creado')
}

export async function updateService(
  serviceId: string,
  input: unknown,
  includePrice = true,
): Promise<ActionResult<Service>> {
  const parsed = serviceSchema.safeParse(input)
  if (!parsed.success) return fail('Revisa los datos', zodFieldErrors(parsed.error.issues))
  if (!uuid.safeParse(serviceId).success) return fail('Ese servicio ya no existe')
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('save_service', {
    p: { ...payload(parsed.data, includePrice), id: serviceId },
  })
  if (error) return fail(dbErrorMessage(error))
  revalidatePath('/services')
  return ok(data as unknown as Service, 'Cambios guardados')
}

export async function setServiceActive(serviceId: string, active: boolean): Promise<ActionResult<Service>> {
  if (!uuid.safeParse(serviceId).success || typeof active !== 'boolean') return fail('Datos no válidos')
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('save_service', { p: { id: serviceId, active } })
  if (error) return fail(dbErrorMessage(error))
  revalidatePath('/services')
  return ok(data as unknown as Service, active ? 'Servicio activado' : 'Servicio desactivado')
}
