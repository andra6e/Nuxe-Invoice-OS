import 'server-only'
import { cache } from 'react'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import type { PortalInvoice, PortalInvoices, PortalPayments } from './types'

// El portal solo habla con las funciones portal_*: la base decide qué cliente ve cada cuenta y qué campos salen.

type PortalQuery = { client_id?: string; page?: number }

export async function getPortalInvoices(p: PortalQuery & { status?: string }): Promise<PortalInvoices> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('portal_list_invoices', { p })
  if (error) throw new Error(`No se pudieron cargar las facturas: ${error.message}`)
  return data as unknown as PortalInvoices
}

export async function getPortalPayments(p: PortalQuery): Promise<PortalPayments> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('portal_list_payments', { p })
  if (error) throw new Error(`No se pudieron cargar los pagos: ${error.message}`)
  return data as unknown as PortalPayments
}

/** Una factura propia, o null si es ajena, está en borrador o no existe: las tres responden igual. */
export const getPortalInvoice = cache(async (id: string): Promise<PortalInvoice | null> => {
  if (!z.uuid().safeParse(id).success) return null
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('portal_invoice', { p_id: id })
  if (error) {
    if (error.code === '42501') return null
    throw new Error(`No se pudo cargar la factura: ${error.message}`)
  }
  return data as unknown as PortalInvoice
})
