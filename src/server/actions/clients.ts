'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import {
  clientBillingSchema,
  clientContactSchema,
  clientSchema,
  clientUpdateSchema,
  endClientSchema,
} from '@/lib/schemas'
import { createClient } from '@/lib/supabase/server'
import { listClients } from '../queries'
import type { ClientDetail } from '../types'
import { dbErrorMessage, fail, ok, zodFieldErrors, type ActionResult } from '../errors'

const uuid = z.uuid()

/** Alta de cliente en los negocios elegidos. La clave de idempotencia evita duplicados por doble envío. */
export async function createClientRecord(
  orgId: string,
  idempotencyKey: string,
  input: unknown,
): Promise<ActionResult<ClientDetail>> {
  const parsed = clientSchema.safeParse(input)
  if (!parsed.success) return fail('Revisa los datos', zodFieldErrors(parsed.error.issues))
  if (!uuid.safeParse(orgId).success || !uuid.safeParse(idempotencyKey).success)
    return fail('Recarga la página e inténtalo de nuevo')
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('save_client', {
    p: { ...parsed.data, organization_id: orgId, idempotency_key: idempotencyKey },
  })
  if (error) return fail(dbErrorMessage(error))
  revalidatePath('/', 'layout')
  return ok(data as unknown as ClientDetail, 'Cliente creado')
}

export async function updateClientRecord(clientId: string, input: unknown): Promise<ActionResult<ClientDetail>> {
  const parsed = clientUpdateSchema.safeParse(input)
  if (!parsed.success) return fail('Revisa los datos', zodFieldErrors(parsed.error.issues))
  if (!uuid.safeParse(clientId).success) return fail('Ese cliente ya no existe')
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('save_client', { p: { ...parsed.data, id: clientId } })
  if (error) return fail(dbErrorMessage(error))
  revalidatePath('/', 'layout')
  return ok(data as unknown as ClientDetail, 'Cambios guardados')
}

/** Solo el correo o el teléfono: el resto de la ficha no cambia. */
export async function saveClientContact(clientId: string, input: unknown): Promise<ActionResult<null>> {
  const parsed = clientContactSchema.safeParse(input)
  if (!parsed.success || !uuid.safeParse(clientId).success) return fail('Revisa los datos')
  const supabase = await createClient()
  const { error } = await supabase.rpc('save_client', { p: { ...parsed.data, id: clientId } })
  if (error) return fail(dbErrorMessage(error))
  revalidatePath('/', 'layout')
  return ok(null, 'Guardado en la ficha del cliente')
}

export async function setClientStatus(clientId: string, status: 'active' | 'archived'): Promise<ActionResult<null>> {
  if (!uuid.safeParse(clientId).success || !['active', 'archived'].includes(status)) return fail('Datos no válidos')
  const supabase = await createClient()
  const { error } = await supabase.rpc('save_client', { p: { id: clientId, status } })
  if (error) return fail(dbErrorMessage(error))
  revalidatePath('/', 'layout')
  return ok(null, status === 'archived' ? 'Cliente archivado' : 'Cliente reactivado')
}

export async function saveClientBilling(
  businessId: string,
  clientId: string,
  input: unknown,
): Promise<ActionResult<null>> {
  const parsed = clientBillingSchema.safeParse(input)
  if (!parsed.success) return fail('Revisa los datos', zodFieldErrors(parsed.error.issues))
  if (!uuid.safeParse(businessId).success || !uuid.safeParse(clientId).success) return fail('Datos no válidos')
  const supabase = await createClient()
  const { error } = await supabase.rpc('save_client_billing', {
    p: { ...parsed.data, business_id: businessId, client_id: clientId },
  })
  if (error) return fail(dbErrorMessage(error))
  revalidatePath('/', 'layout')
  return ok(null, 'Condiciones guardadas')
}

export type ClientMatch = { id: string; name: string; client_type: string; status: string }

/**
 * Clientes visibles cuyo nombre contiene el texto. Sirve para avisar de posibles duplicados al dar de alta
 * y para elegir un cliente final existente. Nunca devuelve datos de contacto.
 */
export async function searchClients(
  orgId: string,
  q: string,
  opts?: { excludeAgencies?: boolean },
): Promise<ClientMatch[]> {
  const text = q.trim().slice(0, 100)
  if (!uuid.safeParse(orgId).success || text.length < 2) return []
  try {
    const page = await listClients({
      organizationId: orgId,
      q: text,
      status: 'all',
      pageSize: 10,
      clientType: undefined,
    })
    return page.items
      .filter((c) => !opts?.excludeAgencies || c.client_type !== 'agency')
      .map((c) => ({ id: c.id, name: c.name, client_type: c.client_type, status: c.status }))
  } catch {
    return []
  }
}

export async function linkEndClient(agencyId: string, endClientId: string): Promise<ActionResult<ClientDetail>> {
  if (!uuid.safeParse(agencyId).success || !uuid.safeParse(endClientId).success) return fail('Datos no válidos')
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('set_agency_link', {
    p: { agency_id: agencyId, end_client_id: endClientId, status: 'active' },
  })
  if (error) return fail(dbErrorMessage(error))
  revalidatePath('/', 'layout')
  return ok(data as unknown as ClientDetail, 'Cliente final vinculado')
}

export async function createEndClient(
  agencyId: string,
  idempotencyKey: string,
  input: unknown,
): Promise<ActionResult<ClientDetail>> {
  const parsed = endClientSchema.safeParse(input)
  if (!parsed.success) return fail('Revisa los datos', zodFieldErrors(parsed.error.issues))
  if (!uuid.safeParse(agencyId).success || !uuid.safeParse(idempotencyKey).success)
    return fail('Recarga la página e inténtalo de nuevo')
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('set_agency_link', {
    p: { agency_id: agencyId, idempotency_key: idempotencyKey, new_client: parsed.data },
  })
  if (error) return fail(dbErrorMessage(error))
  revalidatePath('/', 'layout')
  return ok(data as unknown as ClientDetail, 'Cliente final creado y vinculado')
}

export async function setEndClientLinkStatus(
  agencyId: string,
  endClientId: string,
  status: 'active' | 'inactive',
): Promise<ActionResult<ClientDetail>> {
  if (!uuid.safeParse(agencyId).success || !uuid.safeParse(endClientId).success) return fail('Datos no válidos')
  if (status !== 'active' && status !== 'inactive') return fail('Datos no válidos')
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('set_agency_link', {
    p: { agency_id: agencyId, end_client_id: endClientId, status },
  })
  if (error) return fail(dbErrorMessage(error))
  revalidatePath('/', 'layout')
  return ok(data as unknown as ClientDetail, status === 'inactive' ? 'Vínculo desactivado' : 'Vínculo reactivado')
}
