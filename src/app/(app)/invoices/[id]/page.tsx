import { ChevronLeft, ExternalLink, TriangleAlert } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { z } from 'zod'
import { InvoiceActions } from '@/components/invoices/invoice-actions'
import { InvoiceFrame } from '@/components/invoices/invoice-frame'
import { AddPaymentButton, StatusMenu } from '@/components/invoices/invoice-quick'
import { ReverseAllocationButton } from '@/components/payments/payment-actions'
import { AllocationStatusBadge } from '@/components/payments/payment-status'
import { Panel, PanelHeader } from '@/components/ui/panel'
import { formatDate, formatDateTime, formatMoney } from '@/lib/format'
import { documentPayment, servicePeriodLabel } from '@/lib/invoice-document'
import { invoiceHistory } from '@/lib/invoice-history'
import { shortRange } from '@/lib/period'
import { can as allows } from '@/lib/permissions'
import { quickCan } from '@/lib/quick-edit'
import { cn } from '@/lib/utils'
import { emailReady, emailSender } from '@/server/email'
import { invoiceFileName } from '@/server/invoice-files'
import { getClient, getInvoice, listInvoiceActivity } from '@/server/queries'
import { requireAppContext } from '@/server/session'

export const metadata: Metadata = { title: 'Factura' }
// Enviar por correo genera el PDF y espera al proveedor.
export const maxDuration = 60

export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  // Un id mal formado, inexistente o sin acceso responde igual.
  if (!z.uuid().safeParse(id).success) notFound()
  const [{ org, businesses }, invoice] = await Promise.all([requireAppContext(), getInvoice(id)])
  if (!invoice || invoice.organization_id !== org.id) notFound()
  const business = businesses.find((b) => b.id === invoice.business_id)
  if (!business) notFound()

  const canShare =
    invoice.status !== 'void' && invoice.can.download && allows(business.permissions, 'invoices.share_public')
  const [activity, client] = await Promise.all([
    listInvoiceActivity(invoice.id),
    canShare ? getClient(invoice.client_id) : null,
  ])
  const share = canShare
    ? {
        business: { name: business.name, email: business.email, messages: business.messages },
        client: {
          email: client?.email ?? null,
          phone: client?.phone ?? null,
          country: client?.country ?? null,
          canEdit: !!client?.can_edit,
        },
        fileName: invoiceFileName(invoice, 'pdf'),
        emailFrom: emailReady() ? emailSender() : null,
        activity,
        timeZone: org.timezone,
      }
    : null
  const can = quickCan(business)
  // Una sin enviar debe su total (D-087).
  const quick = {
    id: invoice.id,
    business_id: invoice.business_id,
    number: invoice.number,
    status: invoice.status,
    overdue: invoice.overdue,
    currency: invoice.currency,
    total: invoice.total,
    paid: invoice.paid,
    balance: invoice.status === 'draft' ? invoice.total : invoice.balance,
  }
  const money = (v: string) => formatMoney(v, invoice.currency)
  const period = servicePeriodLabel(invoice.service_period_start, invoice.service_period_end)
  const issued = invoice.status === 'issued'
  const progress = issued && Number(invoice.total) > 0 ? Number(invoice.paid) / Number(invoice.total) : 0
  const deliveries = invoice.items.filter((i) => i.drive_url)
  const history = invoiceHistory(invoice, org.timezone, activity)
  const rows: [string, React.ReactNode][] = [
    ['Emisión', formatDate(invoice.issue_date)],
    ['Vencimiento', formatDate(invoice.due_date, invoice.status === 'draft' ? '—' : 'Sin vencimiento')],
    ['Servicio', shortRange(invoice.service_period_start, invoice.service_period_end) ?? 'Sin período'],
    ...(invoice.contract_number ? ([['Contrato', invoice.contract_number]] as [string, string][]) : []),
  ]

  return (
    <div className="space-y-4">
      <Link href="/invoices" className="inline-flex items-center gap-1 text-[13px] text-muted hover:text-fg">
        <ChevronLeft className="size-4" aria-hidden /> Facturas
      </Link>

      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1 basis-64">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="num text-xl font-semibold tracking-tight text-fg">{invoice.number ?? 'Factura'}</h1>
            <StatusMenu invoice={quick} can={can} today={org.today} />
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
          <InvoiceActions invoice={invoice} businessName={business.name} share={share} />
          {invoice.can.record_payment && can.pay && (
            <AddPaymentButton
              invoice={quick}
              today={org.today}
              moreHref={`/payments/new?negocio=${business.slug}&cliente=${invoice.client_id}&factura=${invoice.id}`}
            />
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
            <div className="px-5 pt-4 pb-4">
              <p className="text-xs text-muted">
                {invoice.status === 'void' ? 'Total' : issued ? 'Por cobrar' : 'Por cobrar · sin enviar'}
              </p>
              <p className="num mt-0.5 text-2xl font-semibold tracking-tight text-fg">
                {money(issued ? invoice.balance : invoice.total)}
              </p>
              {issued && (
                <>
                  <div aria-hidden className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-3">
                    <div
                      className="h-full origin-left grow-x rounded-full bg-success"
                      style={{ width: `${Math.min(100, progress * 100)}%` }}
                    />
                  </div>
                  <p className="num mt-2 flex justify-between gap-3 text-xs text-muted">
                    <span>Cobrado {money(invoice.paid)}</span>
                    <span>Total {money(invoice.total)}</span>
                  </p>
                </>
              )}
            </div>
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
              <PanelHeader title={invoice.allocations.length > 1 ? 'Pagos parciales' : 'Cobros'} />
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
          {deliveries.length > 0 && (
            <Panel>
              <PanelHeader title="Entregas" />
              <ul className="max-h-72 overflow-y-auto border-t border-border">
                {deliveries.map((d, i) => (
                  <li key={i} className="border-b border-border last:border-0">
                    <a
                      href={d.drive_url!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-3 px-5 py-2.5 text-[13px] text-fg transition-colors hover:bg-surface-2/50"
                    >
                      <span className="min-w-0 flex-1 truncate">
                        {[d.end_client_name, d.description].filter(Boolean).join(' · ')}
                      </span>
                      <ExternalLink className="size-3.5 shrink-0 text-accent" aria-label="Se abre en otra pestaña" />
                    </a>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
          <Panel>
            <PanelHeader title="Historial" />
            <ol
              tabIndex={0}
              aria-label="Historial"
              className="max-h-[26rem] overflow-y-auto border-t border-border px-5 py-4 focus-visible:outline-offset-[-2px]"
            >
              {history.map((e) => (
                <li key={e.key} className="group relative flex gap-3 pb-4 text-[13px] last:pb-0">
                  <span
                    aria-hidden
                    className="absolute top-3 bottom-[-6px] left-[3.5px] w-px bg-border group-last:hidden"
                  />
                  <span
                    aria-hidden
                    className={cn(
                      'relative mt-[7px] size-2 shrink-0 rounded-full',
                      e.tone === 'success' ? 'bg-success' : e.tone === 'danger' ? 'bg-danger' : 'bg-border-strong',
                    )}
                  />
                  <span className="min-w-0 flex-1">
                    {e.href ? (
                      <Link href={e.href} className="text-fg hover:underline">
                        {e.title}
                      </Link>
                    ) : (
                      <span className="text-fg">{e.title}</span>
                    )}
                    {e.detail && <span className="block text-xs break-words text-muted">{e.detail}</span>}
                    <span className="num block text-xs text-muted">
                      {e.at && e.at.length > 10 ? formatDateTime(e.at, org.timezone) : formatDate(e.at, 'Sin fecha')}
                    </span>
                  </span>
                </li>
              ))}
            </ol>
          </Panel>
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
