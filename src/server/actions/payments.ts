'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { allocationInputSchema, feeSchema, paymentMethodSchema, paymentSchema, reasonSchema } from '@/lib/schemas'
import { createClient } from '@/lib/supabase/server'
import { dbErrorMessage, fail, ok, zodFieldErrors, type ActionResult } from '../errors'
import { getPaymentMethods, listOpenInvoices } from '../queries'
import type { OpenInvoice } from '../types'

// La base comprueba permisos, cliente, moneda, tasa y saldos (A07, X10, X11). Aquí solo se filtra la forma.
const uuid = z.uuid()
const STALE = 'Recarga la página e inténtalo de nuevo'

const done = <T>(data: T, message: string) => {
  revalidatePath('/', 'layout')
  return ok(data, message)
}

export async function recordPayment(
  businessId: string,
  idempotencyKey: string,
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  const parsed = paymentSchema.safeParse(input)
  if (!parsed.success) return fail('Revisa los datos', zodFieldErrors(parsed.error.issues))
  if (!uuid.safeParse(businessId).success || !uuid.safeParse(idempotencyKey).success) return fail(STALE)
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('record_payment', {
    p: { ...parsed.data, business_id: businessId, idempotency_key: idempotencyKey },
  })
  if (error) return fail(dbErrorMessage(error))
  const saved = data as unknown as { id: string; allocations: number }
  return done(
    { id: saved.id },
    saved.allocations > 0 ? 'Cobro registrado y aplicado' : 'Cobro registrado (queda como saldo a favor)',
  )
}

export async function allocatePayment(
  paymentId: string,
  idempotencyKey: string,
  allocations: unknown,
): Promise<ActionResult<null>> {
  const parsed = z.array(allocationInputSchema).min(1, 'Elige al menos una factura').max(50).safeParse(allocations)
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? 'Revisa los importes')
  if (!uuid.safeParse(paymentId).success || !uuid.safeParse(idempotencyKey).success) return fail(STALE)
  const supabase = await createClient()
  const { error } = await supabase.rpc('allocate_payment', {
    p: { payment_id: paymentId, allocations: parsed.data, idempotency_key: idempotencyKey },
  })
  if (error) return fail(dbErrorMessage(error))
  return done(null, 'Cobro aplicado')
}

export async function reverseAllocation(
  allocationId: string,
  reason: string,
  idempotencyKey: string,
): Promise<ActionResult<null>> {
  const r = reasonSchema.safeParse(reason)
  if (!r.success) return fail(r.error.issues[0]!.message)
  if (!uuid.safeParse(allocationId).success || !uuid.safeParse(idempotencyKey).success) return fail(STALE)
  const supabase = await createClient()
  const { error } = await supabase.rpc('reverse_allocation', {
    p: { allocation_id: allocationId, reason: r.data, idempotency_key: idempotencyKey },
  })
  if (error) return fail(dbErrorMessage(error))
  return done(null, 'Asignación revertida')
}

export async function voidPayment(
  paymentId: string,
  reason: string,
  idempotencyKey: string,
): Promise<ActionResult<null>> {
  const r = reasonSchema.safeParse(reason)
  if (!r.success) return fail(r.error.issues[0]!.message)
  if (!uuid.safeParse(paymentId).success || !uuid.safeParse(idempotencyKey).success) return fail(STALE)
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('void_payment', {
    p: { payment_id: paymentId, reason: r.data, idempotency_key: idempotencyKey },
  })
  if (error) return fail(dbErrorMessage(error))
  const { reversed } = data as unknown as { reversed: number }
  return done(
    null,
    reversed > 0
      ? `Cobro anulado: ${reversed} ${reversed === 1 ? 'asignación revertida' : 'asignaciones revertidas'}`
      : 'Cobro anulado',
  )
}

/** Comisión del cobro como gasto (D-031). Si ya se pagó, el desembolso sale con la fecha y el método del cobro. */
export async function recordPaymentFee(
  payment: { id: string; businessId: string; date: string; methodId: string | null },
  idempotencyKey: string,
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  const parsed = feeSchema.safeParse(input)
  if (!parsed.success) return fail('Revisa los datos', zodFieldErrors(parsed.error.issues))
  const ids = [payment.id, payment.businessId, idempotencyKey]
  if (ids.some((id) => !uuid.safeParse(id).success) || (payment.methodId && !uuid.safeParse(payment.methodId).success))
    return fail(STALE)
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('record_expense', {
    p: {
      business_id: payment.businessId,
      related_payment_id: payment.id,
      description: parsed.data.description,
      amount: parsed.data.amount,
      idempotency_key: idempotencyKey,
      ...(parsed.data.paid
        ? {
            disbursement: {
              amount: parsed.data.amount,
              payment_date: payment.date,
              method_id: payment.methodId,
            },
          }
        : {}),
    },
  })
  if (error) return fail(dbErrorMessage(error))
  return done({ id: (data as unknown as { id: string }).id }, 'Comisión registrada como gasto')
}

/** Facturas emitidas con saldo de un cliente, para el formulario de cobro. */
export async function loadOpenInvoices(businessId: string, clientId: string): Promise<OpenInvoice[]> {
  if (!uuid.safeParse(businessId).success || !uuid.safeParse(clientId).success) return []
  return listOpenInvoices(businessId, clientId)
}

/** Métodos activos de un negocio, para el abono rápido. */
export async function loadPaymentMethods(businessId: string): Promise<{ id: string; name: string }[]> {
  if (!uuid.safeParse(businessId).success) return []
  const methods = await getPaymentMethods(businessId).catch(() => [])
  return methods.filter((m) => m.active).map(({ id, name }) => ({ id, name }))
}

export async function savePaymentMethod(
  businessId: string,
  methodId: string | null,
  input: unknown,
): Promise<ActionResult<null>> {
  const parsed = paymentMethodSchema.safeParse(input)
  if (!parsed.success) return fail('Revisa los datos', zodFieldErrors(parsed.error.issues))
  if (!uuid.safeParse(methodId ?? businessId).success) return fail(STALE)
  const supabase = await createClient()
  const { error } = await supabase.rpc('save_payment_method', {
    p: { ...parsed.data, ...(methodId ? { id: methodId } : { business_id: businessId }) },
  })
  if (error) return fail(dbErrorMessage(error))
  return done(null, 'Método guardado')
}
