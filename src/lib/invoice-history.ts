import { formatMoney } from '@/lib/format'
import type { InvoiceDetail } from '@/server/types'

export type InvoiceEvent = {
  key: string
  /** Instante, o fecha sin hora en los cobros (la del pago, no la del registro). null si no se conoce. */
  at: string | null
  title: string
  detail?: string
  tone: 'neutral' | 'success' | 'danger'
  href?: string
}

type Source = Pick<
  InvoiceDetail,
  'created_at' | 'issued_at' | 'issue_date' | 'voided_at' | 'void_reason' | 'number' | 'currency' | 'allocations'
>

const day = (at: string | null, timeZone: string) =>
  !at || at.length === 10 ? (at ?? '') : new Intl.DateTimeFormat('en-CA', { timeZone }).format(new Date(at))

/** Lo que le ha pasado a la factura, de lo más reciente a lo más antiguo. Sale de los propios registros, no se escribe aparte. */
export function invoiceHistory(invoice: Source, timeZone: string): InvoiceEvent[] {
  // La emisión cuenta por la fecha de la factura. Una cargada después (importada) se registró más tarde de lo que se emitió.
  const issuedOn = invoice.issued_at && (invoice.issue_date ?? invoice.issued_at)
  const late = !!issuedOn && day(invoice.created_at, timeZone) > day(issuedOn, timeZone)
  const events: (InvoiceEvent & { order: number })[] = [
    {
      key: 'created',
      at: invoice.created_at,
      title: late ? 'Registrada en el sistema' : 'Borrador creado',
      tone: 'neutral',
      order: late ? 5 : 0,
    },
  ]
  if (issuedOn)
    events.push({ key: 'issued', at: issuedOn, title: `Emitida como ${invoice.number}`, tone: 'neutral', order: 1 })
  for (const a of invoice.allocations) {
    const amount = formatMoney(a.amount_applied, invoice.currency)
    events.push({
      key: a.id,
      at: a.payment_date,
      title: `Cobro de ${amount}`,
      detail:
        [
          a.method_name,
          a.reference,
          a.payment_currency !== invoice.currency && formatMoney(a.amount_from_payment, a.payment_currency),
        ]
          .filter(Boolean)
          .join(' · ') || undefined,
      tone: a.status === 'reversed' ? 'neutral' : 'success',
      href: `/payments/${a.payment_id}`,
      order: 2,
    })
    if (a.status === 'reversed')
      events.push({
        key: `${a.id}-r`,
        at: a.reversed_at,
        title: `Cobro de ${amount} revertido`,
        detail: a.reverse_reason ?? undefined,
        tone: 'danger',
        order: 3,
      })
  }
  if (invoice.voided_at)
    events.push({
      key: 'voided',
      at: invoice.voided_at,
      title: 'Anulada',
      detail: invoice.void_reason ?? undefined,
      tone: 'danger',
      order: 4,
    })
  // Por día y, dentro del mismo día, en el orden natural: un cobro solo tiene fecha, sin hora.
  return events.sort((a, b) => day(b.at, timeZone).localeCompare(day(a.at, timeZone)) || b.order - a.order)
}
