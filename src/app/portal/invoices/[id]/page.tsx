import { ChevronLeft, Download, ExternalLink, FolderOpen, HandCoins } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { InvoiceFrame } from '@/components/invoices/invoice-frame'
import { InvoiceStatusBadge } from '@/components/invoices/invoice-status'
import { Button } from '@/components/ui/button'
import { Panel, PanelHeader } from '@/components/ui/panel'
import { formatDate, formatMoney } from '@/lib/format'
import { safeUrl } from '@/lib/invoice-document'
import { getPortalInvoice } from '@/server/portal'
import { requirePortal } from '@/server/session'

export const metadata: Metadata = { title: 'Factura' }

export default async function PortalInvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }] = await Promise.all([params, requirePortal()])
  const invoice = await getPortalInvoice(id)
  if (!invoice) notFound()
  const doc = invoice.document
  const deliveries = doc.items.flatMap((item) => {
    const url = safeUrl(item.drive_url)
    return url ? [{ url, title: item.description.trim().split(/\r?\n/)[0]!, client: item.end_client_name }] : []
  })

  return (
    <div className="space-y-4">
      <Link href="/portal" className="inline-flex items-center gap-1 text-[13px] text-muted hover:text-fg">
        <ChevronLeft className="size-4" aria-hidden /> Facturas
      </Link>

      <header className="flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1 basis-60">
          <h1 className="text-xl font-semibold tracking-tight text-fg">
            <span className="num">{doc.number}</span>
          </h1>
          <p className="mt-1.5 flex flex-wrap items-center gap-2 text-[13px] text-muted">
            <InvoiceStatusBadge
              status={invoice.status}
              overdue={invoice.overdue}
              paid={invoice.paid}
              balance={invoice.balance}
            />
            {doc.business.name}
            {doc.due_date && invoice.status === 'issued' && <span>· Vence el {formatDate(doc.due_date)}</span>}
          </p>
        </div>
        <Button asChild variant="primary">
          <a href={`/portal/invoices/${invoice.id}/document`} download>
            <Download /> Descargar PDF
          </a>
        </Button>
      </header>

      {invoice.status === 'void' && (
        <p className="rounded-xl border border-border bg-surface-2 px-4 py-3 text-[13px] text-muted">
          Esta factura se anuló: no tienes que pagarla.
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Panel>
          <PanelHeader icon={<HandCoins />} title="Pagos" />
          <dl className="border-t border-border px-5 py-3 text-[13px]">
            {[
              ['Total', doc.total],
              ['Pagado', invoice.paid],
              ['Saldo', invoice.balance],
            ].map(([label, amount]) => (
              <div key={label} className="flex justify-between gap-3 py-1 text-muted last:font-medium last:text-fg">
                <dt>{label}</dt>
                <dd className="num">{formatMoney(amount!, doc.currency)}</dd>
              </div>
            ))}
          </dl>
          {invoice.payments.length > 0 && (
            <ul className="border-t border-border px-5 py-3 text-[13px]" aria-label="Pagos aplicados">
              {invoice.payments.map((p, n) => (
                <li key={n} className="flex justify-between gap-3 py-1">
                  <span className="num text-muted">{formatDate(p.date, 'Sin fecha')}</span>
                  <span className="num text-fg">{formatMoney(p.amount, doc.currency)}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel>
          <PanelHeader icon={<FolderOpen />} title="Entregas" />
          {deliveries.length === 0 ? (
            <p className="border-t border-border px-5 py-4 text-[13px] text-muted">
              Esta factura no tiene archivos compartidos.
            </p>
          ) : (
            <ul className="border-t border-border">
              {deliveries.map((d, n) => (
                <li key={n} className="border-b border-border last:border-0">
                  <a
                    href={d.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 px-5 py-3 text-[13px] hover:bg-surface-2/50"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium text-fg">{d.title}</span>
                      {d.client && <span className="block truncate text-xs text-subtle">{d.client}</span>}
                    </span>
                    <ExternalLink className="size-4 shrink-0 text-subtle" aria-label="Se abre en otra pestaña" />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <InvoiceFrame document={doc} state={invoice.status} payment={{ paid: invoice.paid, balance: invoice.balance }} />
    </div>
  )
}
