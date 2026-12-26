'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import {
  disbursementSchema,
  expenseCategorySchema,
  expenseSchema,
  reasonSchema,
  recurringExpenseSchema,
  vendorSchema,
} from '@/lib/schemas'
import { createClient } from '@/lib/supabase/server'
import { dbErrorMessage, fail, ok, zodFieldErrors, type ActionResult } from '../errors'

// La base comprueba permisos, la categoría y el proveedor del negocio, X13 y D-030. Aquí solo se filtra la forma.
const uuid = z.uuid()
const STALE = 'Recarga la página e inténtalo de nuevo'

const done = <T>(data: T, message: string) => {
  revalidatePath('/', 'layout')
  return ok(data, message)
}

/** Gasto nuevo y confirmado. Con `disbursement` registra también su pago en la misma transacción. */
export async function recordExpense(
  businessId: string,
  idempotencyKey: string,
  input: unknown,
  disbursement: unknown | null,
): Promise<ActionResult<{ id: string }>> {
  const parsed = expenseSchema.safeParse(input)
  if (!parsed.success) return fail('Revisa los datos', zodFieldErrors(parsed.error.issues))
  let paid: z.infer<typeof disbursementSchema> | null = null
  if (disbursement) {
    const d = disbursementSchema.safeParse(disbursement)
    if (!d.success) {
      const errors = zodFieldErrors(d.error.issues)
      return fail(
        'Revisa el pago',
        Object.fromEntries(Object.entries(errors).map(([k, v]) => [`disbursement.${k}`, v])),
      )
    }
    paid = d.data
  }
  if (!uuid.safeParse(businessId).success || !uuid.safeParse(idempotencyKey).success) return fail(STALE)
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('record_expense', {
    p: {
      ...parsed.data,
      business_id: businessId,
      idempotency_key: idempotencyKey,
      ...(paid ? { disbursement: paid } : {}),
    },
  })
  if (error) return fail(dbErrorMessage(error))
  return done({ id: (data as unknown as { id: string }).id }, paid ? 'Gasto y pago registrados' : 'Gasto registrado')
}

export async function updateExpense(expenseId: string, input: unknown): Promise<ActionResult<null>> {
  const parsed = expenseSchema.safeParse(input)
  if (!parsed.success) return fail('Revisa los datos', zodFieldErrors(parsed.error.issues))
  if (!uuid.safeParse(expenseId).success) return fail(STALE)
  const supabase = await createClient()
  // Un comprobante no se quita: solo se reemplaza si se sube otro.
  const { receipt_path, ...fields } = parsed.data
  const { error } = await supabase.rpc('update_expense', {
    p: { ...fields, ...(receipt_path ? { receipt_path } : {}), id: expenseId },
  })
  if (error) return fail(dbErrorMessage(error))
  return done(null, 'Gasto actualizado')
}

export async function confirmExpense(expenseId: string): Promise<ActionResult<null>> {
  if (!uuid.safeParse(expenseId).success) return fail(STALE)
  const supabase = await createClient()
  const { error } = await supabase.rpc('confirm_expense', { p: { id: expenseId } })
  if (error) return fail(dbErrorMessage(error))
  return done(null, 'Gasto confirmado')
}

export async function voidExpense(
  expenseId: string,
  reason: string,
  idempotencyKey: string,
): Promise<ActionResult<null>> {
  const r = reasonSchema.safeParse(reason)
  if (!r.success) return fail(r.error.issues[0]!.message)
  if (!uuid.safeParse(expenseId).success || !uuid.safeParse(idempotencyKey).success) return fail(STALE)
  const supabase = await createClient()
  const { error } = await supabase.rpc('void_expense', {
    p: { expense_id: expenseId, reason: r.data, idempotency_key: idempotencyKey },
  })
  if (error) return fail(dbErrorMessage(error))
  return done(null, 'Gasto anulado')
}

export async function recordDisbursement(
  expenseId: string,
  idempotencyKey: string,
  input: unknown,
): Promise<ActionResult<null>> {
  const parsed = disbursementSchema.safeParse(input)
  if (!parsed.success) return fail('Revisa los datos', zodFieldErrors(parsed.error.issues))
  if (!uuid.safeParse(expenseId).success || !uuid.safeParse(idempotencyKey).success) return fail(STALE)
  const supabase = await createClient()
  const { error } = await supabase.rpc('record_expense_disbursement', {
    p: { ...parsed.data, expense_id: expenseId, idempotency_key: idempotencyKey },
  })
  if (error) return fail(dbErrorMessage(error))
  return done(null, 'Pago registrado')
}

export async function voidDisbursement(
  disbursementId: string,
  reason: string,
  idempotencyKey: string,
): Promise<ActionResult<null>> {
  const r = reasonSchema.safeParse(reason)
  if (!r.success) return fail(r.error.issues[0]!.message)
  if (!uuid.safeParse(disbursementId).success || !uuid.safeParse(idempotencyKey).success) return fail(STALE)
  const supabase = await createClient()
  const { error } = await supabase.rpc('void_disbursement', {
    p: { disbursement_id: disbursementId, reason: r.data, idempotency_key: idempotencyKey },
  })
  if (error) return fail(dbErrorMessage(error))
  return done(null, 'Pago anulado')
}

export async function saveVendor(
  businessId: string,
  vendorId: string | null,
  input: unknown,
): Promise<ActionResult<{ id: string; name: string }>> {
  const parsed = vendorSchema.safeParse(input)
  if (!parsed.success) return fail('Revisa los datos', zodFieldErrors(parsed.error.issues))
  if (!uuid.safeParse(vendorId ?? businessId).success) return fail(STALE)
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('save_vendor', {
    p: { ...parsed.data, ...(vendorId ? { id: vendorId } : { business_id: businessId }) },
  })
  if (error) return fail(dbErrorMessage(error))
  return done(data as unknown as { id: string; name: string }, 'Proveedor guardado')
}

export async function saveExpenseCategory(
  businessId: string,
  categoryId: string | null,
  input: unknown,
): Promise<ActionResult<null>> {
  const parsed = expenseCategorySchema.safeParse(input)
  if (!parsed.success) return fail('Revisa los datos', zodFieldErrors(parsed.error.issues))
  if (!uuid.safeParse(categoryId ?? businessId).success) return fail(STALE)
  const supabase = await createClient()
  const { error } = await supabase.rpc('save_expense_category', {
    p: { ...parsed.data, ...(categoryId ? { id: categoryId } : { business_id: businessId }) },
  })
  if (error) return fail(dbErrorMessage(error))
  return done(null, 'Categoría guardada')
}

export async function saveRecurringExpense(
  businessId: string,
  recurrenceId: string | null,
  input: unknown,
): Promise<ActionResult<null>> {
  const parsed = recurringExpenseSchema.safeParse(input)
  if (!parsed.success) return fail('Revisa los datos', zodFieldErrors(parsed.error.issues))
  if (!uuid.safeParse(recurrenceId ?? businessId).success) return fail(STALE)
  const supabase = await createClient()
  const { error } = await supabase.rpc('save_recurring_expense', {
    p: { ...parsed.data, ...(recurrenceId ? { id: recurrenceId } : { business_id: businessId }) },
  })
  if (error) return fail(dbErrorMessage(error))
  return done(null, 'Recurrencia guardada')
}

/** Crea los gastos «por revisar» de las recurrencias vencidas. Nunca registra pagos. */
export async function generateRecurringExpenses(
  organizationId: string,
  businessId: string | null,
): Promise<ActionResult<{ generated: number }>> {
  if (!uuid.safeParse(organizationId).success || (businessId && !uuid.safeParse(businessId).success)) return fail(STALE)
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('generate_recurring_expenses', {
    p: { organization_id: organizationId, business_id: businessId },
  })
  if (error) return fail(dbErrorMessage(error))
  const { generated } = data as unknown as { generated: number }
  return done(
    { generated },
    generated === 0
      ? 'No había gastos recurrentes por generar'
      : `${generated} ${generated === 1 ? 'gasto generado' : 'gastos generados'} para revisar`,
  )
}
