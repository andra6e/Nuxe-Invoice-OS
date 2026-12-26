import 'server-only'
import { cache } from 'react'
import type { InvoiceDocument } from '@/lib/invoice-document'
import { createAdminClient, hasAdminKey } from '@/lib/supabase/admin'
import { clientIp } from './client-ip'

export type PublicInvoice = {
  organization_id: string
  business_id: string
  invoice_id: string
  snapshot_id: string
  document: InvoiceDocument
  paid: string
  balance: string
  overdue: boolean
  expires_at: string
}

export type PublicInvoiceResult =
  { status: 'ok'; invoice: PublicInvoice } | { status: 'not-found' } | { status: 'limited' } | { status: 'unavailable' }

/**
 * Abre una factura por su enlace público. Inexistente, caducado, revocado y anulado responden igual.
 * La base limita los intentos por IP.
 */
export const openPublicInvoice = cache(async (token: string): Promise<PublicInvoiceResult> => {
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return { status: 'not-found' }
  if (!hasAdminKey()) return { status: 'unavailable' }
  const { data, error } = await createAdminClient().rpc('public_invoice_by_token', {
    p_token: token,
    p_ip: await clientIp(),
  })
  if (error) {
    if (error.code === 'P0001') return { status: 'limited' }
    console.error('[enlace público]', error.code, error.message)
    return { status: 'unavailable' }
  }
  return data ? { status: 'ok', invoice: data as unknown as PublicInvoice } : { status: 'not-found' }
})
