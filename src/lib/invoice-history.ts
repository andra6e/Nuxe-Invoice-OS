import { formatMoney } from '@/lib/format'
import type { InvoiceActivity, InvoiceDetail } from '@/server/types'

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
> &
  Partial<Pick<InvoiceDetail, 'revisions'>>

const day = (at: string | null, timeZone: string) =>
  !at || at.length === 10 ? (at ?? '') : new Intl.DateTimeFormat('en-CA', { timeZone }).format(new Date(at))

const CHANNEL = { whatsapp: 'WhatsApp', email: 'Correo' } as const

/** Cada acción con su nombre: copiar o abrir no es enviar, y solo el proveedor confirma un envío. */
function activityTitle(a: InvoiceActivity) {
  switch (a.kind) {
    case 'pdf_downloaded':
      return 'PDF descargado'
    case 'png_downloaded':
      return 'PNG descargado'
    case 'message_copied':
      return 'Mensaje copiado'
    case 'whatsapp_opened':
      return 'WhatsApp abierto'
    case 'mail_opened':
      return 'Correo abierto en tu programa'
    case 'file_shared':
      return 'PDF compartido desde el dispositivo'
    case 'email':
      return {
        sent: 'Correo enviado correctamente',
        failed: 'Error de envío',
        sending: 'Enviando correo',
        unknown: 'Envío sin confirmar',
        done: 'Correo',
      }[a.status]
  }
}

function activityEvents(invoice: Source, activity: InvoiceActivity[], timeZone: string) {
  const events: (InvoiceEvent & { order: number })[] = []
  let last = { same: '', count: 0, title: '' }
  for (const a of activity) {
    const title = activityTitle(a)
    const detail = [
      a.recipient ?? (a.kind === 'message_copied' && a.channel ? CHANNEL[a.channel] : null),
      a.error,
      a.by,
      a.provider_id && `ID ${a.provider_id}`,
    ]
      .filter(Boolean)
      .join(' · ')
    // Repetir lo mismo varias veces seguidas ocupa un renglón, con la última hora.
    const same = [title, detail, day(a.at, timeZone)].join('|')
    if (last.same === same) {
      last.count++
      events.at(-1)!.title = `${last.title} ×${last.count}`
      continue
    }
    last = { same, count: 1, title }
    events.push({
      key: a.id,
      at: a.at,
      title,
      detail: detail || undefined,
      tone: a.status === 'sent' ? 'success' : a.status === 'failed' ? 'danger' : 'neutral',
      // Dentro del mismo día, antes o después de emitir o anular según la hora real.
      order:
        invoice.issued_at && a.at < invoice.issued_at ? 0.5 : invoice.voided_at && a.at < invoice.voided_at ? 3.5 : 6,
    })
  }
  return events
}

/** Lo que le ha pasado a la factura, de lo más reciente a lo más antiguo. Sale de los propios registros, no se escribe aparte. */
export function invoiceHistory(invoice: Source, timeZone: string, activity: InvoiceActivity[] = []): InvoiceEvent[] {
  // La emisión cuenta por la fecha de la factura. Una cargada después (importada) se registró más tarde de lo que se emitió.
  const issuedOn = invoice.issued_at && (invoice.issue_date ?? invoice.issued_at)
  const late = !!issuedOn && day(invoice.created_at, timeZone) > day(issuedOn, timeZone)
  const events: (InvoiceEvent & { order: number })[] = [
    {
      key: 'created',
      at: invoice.created_at,
      title: late ? 'Registrada en el sistema' : 'Factura creada',
      tone: 'neutral',
      order: late ? 5 : 0,
    },
  ]
  if (issuedOn)
    events.push({ key: 'issued', at: issuedOn, title: `Emitida como ${invoice.number}`, tone: 'neutral', order: 1 })
  invoice.revisions?.forEach((r, n) =>
    events.push({
      key: `rev-${n}`,
      at: r.at,
      title: 'Factura editada',
      detail:
        Number(r.before) === Number(r.total)
          ? undefined
          : `De ${formatMoney(r.before, invoice.currency)} a ${formatMoney(r.total, invoice.currency)}`,
      tone: 'neutral',
      order: 3.2,
    }),
  )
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
  events.push(...activityEvents(invoice, activity, timeZone))
  // Por día y, dentro del mismo día, en el orden natural: un cobro solo tiene fecha, sin hora.
  return events.sort((a, b) => day(b.at, timeZone).localeCompare(day(a.at, timeZone)) || b.order - a.order)
}
