'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { publicEnv } from '@/lib/env'
import { DATE_FIELDS, SORTS, type InvoiceFilters } from '@/lib/invoice-list'
import {
  invoiceDraftSchema,
  invoiceMonthSchema,
  quickEditSchema,
  taxRateSchema,
  type QuickEditInput,
} from '@/lib/schemas'
import { createClient } from '@/lib/supabase/server'
import { dbErrorMessage, fail, ok, zodFieldErrors, type ActionResult } from '../errors'
import { listInvoices } from '../queries'
import { requireAppContext } from '../session'
import type { InvoiceListItem, InvoicePatch } from '../types'

// La base comprueba permisos, recalcula todos los importes y decide qué se puede cambiar.
const uuid = z.uuid()
const STALE = 'Recarga la página e inténtalo de nuevo'

const done = <T>(data: T, message: string) => {
  revalidatePath('/', 'layout')
  return ok(data, message)
}

export async function saveInvoiceDraft(
  target: { id: string; version: number } | { businessId: string; idempotencyKey: string },
  input: unknown,
): Promise<ActionResult<{ id: string; version: number }>> {
  const parsed = invoiceDraftSchema.safeParse(input)
  if (!parsed.success) return fail('Revisa los datos', zodFieldErrors(parsed.error.issues))
  const ids = 'id' in target ? [target.id] : [target.businessId, target.idempotencyKey]
  if (ids.some((id) => !uuid.safeParse(id).success)) return fail(STALE)
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('save_invoice_draft', {
    p: {
      ...parsed.data,
      ...('id' in target
        ? { id: target.id, version: target.version }
        : { business_id: target.businessId, idempotency_key: target.idempotencyKey }),
    },
  })
  if (error) return fail(dbErrorMessage(error))
  return done(data as unknown as { id: string; version: number }, 'Factura guardada')
}

/** Las facturas de un mes de la lista. Los permisos los comprueba list_invoices, como en la página. */
export async function loadInvoiceMonth(
  filters: InvoiceFilters,
  month: string,
  page: number,
): Promise<ActionResult<InvoiceListItem[]>> {
  const f = invoiceMonthSchema.safeParse(filters)
  if (!f.success || !/^(\d{4}-\d{2}|none)$/.test(month) || !Number.isInteger(page) || page < 1) return fail(STALE)
  const { org } = await requireAppContext()
  const { items } = await listInvoices({
    organizationId: org.id,
    businessId: f.data.businessId,
    status: f.data.estado,
    q: f.data.q,
    dateField: DATE_FIELDS[f.data.fecha].sql,
    from: f.data.from,
    to: f.data.to,
    sort: f.data.orden ? SORTS[f.data.orden] : undefined,
    dir: f.data.dir,
    month,
    page,
    pageSize: 100,
  })
  return ok(items)
}

export async function issueInvoice(
  invoiceId: string,
  version: number,
  idempotencyKey: string,
): Promise<ActionResult<{ number: string }>> {
  if (!uuid.safeParse(invoiceId).success || !uuid.safeParse(idempotencyKey).success) return fail(STALE)
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('issue_invoice', {
    p: { invoice_id: invoiceId, version, idempotency_key: idempotencyKey },
  })
  if (error) return fail(dbErrorMessage(error))
  const issued = data as unknown as { number: string }
  return done(issued, `Factura ${issued.number} emitida`)
}

/** Cambia estado, número, total o lo pagado sin abrir el editor. Lo pagado se mueve registrando o anulando cobros. */
export async function editInvoice(
  invoiceId: string,
  input: QuickEditInput,
  idempotencyKey: string,
): Promise<ActionResult<InvoicePatch>> {
  const parsed = quickEditSchema.safeParse(input)
  if (!parsed.success) return fail('Revisa los datos', zodFieldErrors(parsed.error.issues))
  if (!uuid.safeParse(invoiceId).success || !uuid.safeParse(idempotencyKey).success) return fail(STALE)
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('edit_invoice', {
    p: { ...parsed.data, invoice_id: invoiceId, idempotency_key: idempotencyKey },
  })
  if (error) return fail(dbErrorMessage(error))
  const row = data as unknown as InvoicePatch
  const saved = {
    status:
      row.status === 'draft' ? 'Factura sin enviar' : row.status === 'void' ? 'Factura anulada' : 'Estado cambiado',
    number: row.number ? `Ahora es ${row.number}` : 'Factura sin número',
    total: 'Total cambiado',
    paid: 'Pagado actualizado',
    balance: 'Saldo actualizado',
    payment: 'Abono registrado',
  }[parsed.data.field]
  return done(row, saved)
}

export async function deleteInvoiceDraft(invoiceId: string): Promise<ActionResult<null>> {
  if (!uuid.safeParse(invoiceId).success) return fail(STALE)
  const supabase = await createClient()
  const { error } = await supabase.rpc('delete_invoice_draft', { p_id: invoiceId })
  if (error) return fail(dbErrorMessage(error))
  return done(null, 'Factura eliminada')
}

/** El token solo viaja en esta respuesta: la base guarda su hash y no se puede volver a mostrar. */
export async function createInvoiceLink(
  invoiceId: string,
  days: number,
): Promise<ActionResult<{ url: string; expiresAt: string }>> {
  if (!uuid.safeParse(invoiceId).success || !Number.isInteger(days)) return fail(STALE)
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('create_public_link', {
    p: { invoice_id: invoiceId, expires_in_days: days },
  })
  if (error) return fail(dbErrorMessage(error))
  const link = data as unknown as { token: string; expires_at: string }
  return done({ url: `${publicEnv.siteUrl}/f/${link.token}`, expiresAt: link.expires_at }, 'Enlace creado')
}

export async function revokeInvoiceLink(linkId: string): Promise<ActionResult<null>> {
  if (!uuid.safeParse(linkId).success) return fail(STALE)
  const supabase = await createClient()
  const { error } = await supabase.rpc('revoke_public_link', { p_id: linkId })
  if (error) return fail(dbErrorMessage(error))
  return done(null, 'Enlace revocado')
}

export async function saveTaxRate(
  businessId: string,
  taxRateId: string | null,
  input: unknown,
): Promise<ActionResult<null>> {
  const parsed = taxRateSchema.safeParse(input)
  if (!parsed.success) return fail('Revisa los datos', zodFieldErrors(parsed.error.issues))
  if (!uuid.safeParse(taxRateId ?? businessId).success) return fail(STALE)
  const supabase = await createClient()
  const { error } = await supabase.rpc('save_tax_rate', {
    p: { ...parsed.data, ...(taxRateId ? { id: taxRateId } : { business_id: businessId }) },
  })
  if (error) return fail(dbErrorMessage(error))
  return done(null, 'Impuesto guardado')
}

export async function setInvoiceSequence(
  businessId: string,
  nextNumber: string,
  reason: string,
): Promise<ActionResult<null>> {
  if (!uuid.safeParse(businessId).success) return fail(STALE)
  const supabase = await createClient()
  const { error } = await supabase.rpc('set_invoice_sequence', {
    p: { business_id: businessId, next_number: nextNumber.trim(), reason: reason.slice(0, 600) },
  })
  if (error) return fail(dbErrorMessage(error))
  return done(null, 'Numeración actualizada')
}
