import { ChevronLeft, HandCoins, TriangleAlert } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { z } from 'zod'
import { InvoiceActions } from '@/components/invoices/invoice-actions'
import { InvoiceFrame } from '@/components/invoices/invoice-frame'
import { InvoiceStatusBadge } from '@/components/invoices/invoice-status'
import { ReverseAllocationButton } from '@/components/payments/payment-actions'
import { AllocationStatusBadge } from '@/components/payments/payment-status'
import { Button } from '@/components/ui/button'
import { Panel, PanelHeader } from '@/components/ui/panel'
import { formatDate, formatDateTime, formatMoney } from '@/lib/format'
import { documentPayment, servicePeriodLabel } from '@/lib/invoice-document'
import { getInvoice } from '@/server/queries'
import { requireAppContext } from '@/server/session'

export const metadata: Metadata = { title: 'Factura' }

export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  // Un id mal formado, inexistente o sin acceso responde igual.
  if (!z.uuid().safeParse(id).success) notFound()
  const [{ org, businesses }, invoice] = await Promise.all([requireAppContext(), getInvoice(id)])
  if (!invoice || invoice.organization_id !== org.id) notFound()
  const business = businesses.find((b) => b.id === invoice.business_id)
  if (!business) notFound()

  const money = (v: string) => formatMoney(v, invoice.currency)
  const period = servicePeriodLabel(invoice.service_period_start, invoice.service_period_end)
  const rows: [string, React.ReactNode][] = [
    ['Total', money(invoice.total)],
    ...(invoice.status === 'issued'
      ? ([
          ['Cobrado', money(invoice.paid)],
          ['Saldo', money(invoice.balance)],
        ] as [string, string][])
      : []),
    ['Emisión', formatDate(invoice.issue_date)],
    ['Vencimiento', formatDate(invoice.due_date, invoice.status === 'draft' ? '—' : 'Sin vencimiento')],
    ['Período de servicio', period ?? 'Sin período'],
    ...(invoice.contract_number ? ([['Contrato', invoice.contract_number]] as [string, string][]) : []),
    ['Creada', formatDateTime(invoice.created_at, org.timezone)],
    ...(invoice.issued_at
      ? ([['Emitida', formatDateTime(invoice.issued_at, org.timezone)]] as [string, string][])
      : []),
    ...(invoice.voided_at
      ? ([['Anulada', formatDateTime(invoice.voided_at, org.timezone)]] as [string, string][])
      : []),
  ]

  return (
    <div className="space-y-4">
      <Link href="/invoices" className="inline-flex items-center gap-1 text-[13px] text-muted hover:text-fg">
        <ChevronLeft className="size-4" aria-hidden /> Facturas
      </Link>

      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1 basis-64">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="num text-xl font-semibold tracking-tight text-fg">{invoice.number ?? 'Borrador'}</h1>
            <InvoiceStatusBadge
              status={invoice.status}
              overdue={invoice.overdue}
              paid={invoice.paid}
              balance={invoice.balance}
            />
          </div>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-[13px] text-muted">
            <span aria-hidden className="size-2 rounded-full" style={{ background: business.accent }} />
            {business.name} ·
            <Link href={`/clients/${invoice.client_id}`} className="hover:text-fg hover:underline">
              {invoice.document.client.name}
            </Link>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <InvoiceActions invoice={invoice} businessName={business.name} timeZone={org.timezone} />
          {invoice.can.record_payment && (
            <Button asChild variant="primary">
              <Link href={`/payments/new?negocio=${business.slug}&cliente=${invoice.client_id}&factura=${invoice.id}`}>
                <HandCoins /> Registrar cobro
              </Link>
            </Button>
          )}
        </div>
      </div>

      {invoice.status === 'void' && <Notice tone="danger">Factura anulada. Motivo: {invoice.void_reason}</Notice>}
      {invoice.status === 'draft' && !period && (
        <Notice tone="warning">
          Sin período de servicio: agrégalo antes de emitir para que la factura cuente en el mes correcto.
        </Notice>
      )}

      <div className="grid items-start grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <InvoiceFrame document={invoice.document} state={invoice.status} payment={documentPayment(invoice)} />
        <div className="space-y-4">
          <Panel>
            <PanelHeader title="Resumen" />
            <dl className="space-y-2.5 border-t border-border px-5 py-4 text-[13px]">
              {rows.map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4">
                  <dt className="text-muted">{label}</dt>
                  <dd className="num text-right text-fg">{value}</dd>
                </div>
              ))}
            </dl>
          </Panel>
          {(invoice.allocations.length > 0 || invoice.can.record_payment) && (
            <Panel>
              <PanelHeader
                icon={<HandCoins />}
                title="Cobros aplicados"
                description="Abonos a esta factura, por fecha de cobro."
              />
              {invoice.allocations.length === 0 ? (
                <p className="border-t border-border px-5 py-4 text-[13px] text-muted">Todavía no tiene cobros.</p>
              ) : (
                <ul className="border-t border-border">
                  {invoice.allocations.map((a) => (
                    <li key={a.id} className="border-b border-border px-5 py-3 text-[13px] last:border-0">
                      <div className="flex items-center justify-between gap-3">
                        <Link href={`/payments/${a.payment_id}`} className="num text-fg hover:underline">
                          {formatDate(a.payment_date, 'Sin fecha')}
                        </Link>
                        <span className={`num ${a.status === 'reversed' ? 'text-subtle line-through' : 'text-fg'}`}>
                          {money(a.amount_applied)}
                        </span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
                        <span className="min-w-0 flex-1 truncate">
                          {[a.method_name, a.reference].filter(Boolean).join(' · ') || 'Sin método'}
                          {a.payment_currency !== invoice.currency &&
                            ` · ${formatMoney(a.amount_from_payment, a.payment_currency)}`}
                        </span>
                        {a.status === 'reversed' ? (
                          <AllocationStatusBadge status={a.status} />
                        ) : (
                          invoice.can.reverse_allocation && (
                            <ReverseAllocationButton
                              allocation={a}
                              label={`${money(a.amount_applied)} aplicados a ${invoice.number}`}
                            />
                          )
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          )}
          {invoice.internal_notes && (
            <Panel>
              <PanelHeader title="Notas internas" description="No salen en la factura." />
              <p className="border-t border-border px-5 py-4 text-[13px] whitespace-pre-wrap text-fg">
                {invoice.internal_notes}
              </p>
            </Panel>
          )}
        </div>
      </div>
    </div>
  )
}

function Notice({ tone, children }: { tone: 'danger' | 'warning'; children: React.ReactNode }) {
  return (
    <p
      className={
        tone === 'danger'
          ? 'flex items-start gap-2 rounded-[12px] border border-danger/30 bg-danger-soft px-4 py-3 text-[13px] text-danger'
          : 'flex items-start gap-2 rounded-[12px] border border-expense/30 bg-expense-soft px-4 py-3 text-[13px] text-expense'
      }
    >
      <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span>{children}</span>
    </p>
  )
}
