import type { InvoiceListItem } from '@/server/types'
import { can } from './permissions'
import { fromUnits, toUnits } from './payment-calc'

/** Lo que hace falta de una factura para cambiarla sin abrirla. */
export type QuickInvoice = Pick<
  InvoiceListItem,
  'id' | 'business_id' | 'number' | 'status' | 'overdue' | 'currency' | 'total' | 'paid' | 'balance'
>
/** Permisos del negocio de la factura que intervienen en la edición rápida. La base vuelve a comprobarlos. */
export type QuickCan = { draft: boolean; issue: boolean; correct: boolean; pay: boolean }

export function quickCan(business: { active: boolean; permissions: readonly string[] }): QuickCan {
  const has = (p: string) => business.active && can(business.permissions, p)
  return {
    draft: has('invoices.write_draft'),
    issue: has('invoices.issue'),
    correct: has('invoices.void'),
    pay: has('payments.record') && has('payments.allocate'),
  }
}

/** Qué celdas de esta factura se pueden cambiar. */
export function editable(i: QuickInvoice, c: QuickCan) {
  const draft = i.status === 'draft'
  const open = i.status !== 'void'
  return {
    status: draft ? c.issue : c.correct || (c.pay && open),
    number: open && (draft ? c.issue : c.correct),
    total: open && (draft ? c.draft : c.correct),
    // Una factura sin enviar se emite con su primer abono.
    paid: open && c.pay && (!draft || c.issue),
  }
}

export type StatusChoice = 'draft' | 'pending' | 'paid' | 'void'
export const STATUS_CHOICES: [StatusChoice, string][] = [
  ['draft', 'Sin enviar'],
  ['pending', 'Pendiente'],
  ['paid', 'Pagada'],
  ['void', 'Anulada'],
]

export function statusChoice(i: QuickInvoice): StatusChoice {
  if (i.status !== 'issued') return i.status
  return Number(i.balance) === 0 ? 'paid' : 'pending'
}

/** Los cambios de estado que existen desde el actual. Vencida y Parcial no se eligen: salen de la fecha y los abonos. */
export function nextChoices(i: QuickInvoice, c: QuickCan): StatusChoice[] {
  const now = statusChoice(i)
  if (now === 'draft')
    return ['draft', ...(c.issue ? (['pending'] as const) : []), ...(c.issue && c.pay ? (['paid'] as const) : [])]
  if (now === 'void') return c.correct ? ['pending', 'void'] : ['void']
  return [
    ...(c.correct ? (['draft'] as const) : []),
    ...(now === 'pending' || c.correct ? (['pending'] as const) : []),
    ...(now === 'paid' || c.pay ? (['paid'] as const) : []),
    ...(c.correct ? (['void'] as const) : []),
  ]
}

export const decimalsIn = (amount: string) => amount.split('.')[1]?.length ?? 0

/** «$1,262.50», «1 262,50» o «1262.5» → «1262.50». null si no es un importe con los decimales de la moneda. */
export function parseAmount(text: string, decimals: number): string | null {
  let v = text.replace(/[^\d.,-]/g, '')
  // Con los dos signos manda el último; una sola coma es decimal salvo que agrupe miles (1,262).
  if (v.includes(',') && v.includes('.')) {
    v = v.lastIndexOf(',') > v.lastIndexOf('.') ? v.replace(/\./g, '').replace(',', '.') : v.replace(/,/g, '')
  } else if (/^\d{1,3}(,\d{3})+$/.test(v)) v = v.replace(/,/g, '')
  else v = v.replace(',', '.')
  const units = toUnits(v, decimals)
  return units === null ? null : fromUnits(units, decimals)
}

export type PaidField = 'payment' | 'paid' | 'balance'

/**
 * Abono, pagado y por cobrar son la misma cifra vista de tres maneras: al escribir una se calculan las otras.
 * `delta` es lo que se registra (positivo) o se corrige (negativo).
 */
export function linkPaid(field: PaidField, text: string, i: Pick<QuickInvoice, 'total' | 'paid'>) {
  const d = decimalsIn(i.total)
  const value = parseAmount(text, d)
  if (value === null) return { ok: false as const, error: text.trim() ? 'Escribe un importe' : null }
  const [n, total, paid] = [toUnits(value, d)!, toUnits(i.total, d)!, toUnits(i.paid, d)!]
  const next = field === 'payment' ? paid + n : field === 'paid' ? n : total - n
  if (next > total) return { ok: false as const, error: 'Supera lo que falta por cobrar' }
  if (next < 0n) return { ok: false as const, error: 'Supera el total de la factura' }
  const delta = next - paid
  return {
    ok: true as const,
    value,
    delta: fromUnits(delta, d),
    payment: delta > 0n ? fromUnits(delta, d) : '',
    paid: fromUnits(next, d),
    balance: fromUnits(total - next, d),
  }
}
