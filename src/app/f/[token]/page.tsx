import { Clock, Download, FileWarning } from 'lucide-react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { InvoiceFrame } from '@/components/invoices/invoice-frame'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { formatMoney } from '@/lib/format'
import { openPublicInvoice } from '@/server/public-invoice'

export const metadata: Metadata = { title: 'Factura', robots: { index: false, follow: false } }

/** La factura que recibe el cliente. Sin sesión y sin nada de la aplicación alrededor. */
export default async function PublicInvoicePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const result = await openPublicInvoice(token)
  if (result.status === 'not-found') notFound()

  if (result.status !== 'ok') {
    return (
      <main className="grid min-h-dvh place-items-center px-4">
        <EmptyState
          icon={result.status === 'limited' ? <Clock /> : <FileWarning />}
          title={result.status === 'limited' ? 'Demasiados intentos' : 'No se puede abrir ahora'}
          description={
            result.status === 'limited'
              ? 'Espera unos minutos y vuelve a abrir el enlace.'
              : 'Inténtalo más tarde o pide que te envíen la factura.'
          }
        />
      </main>
    )
  }

  const { invoice } = result
  const doc = invoice.document
  const paid = Number(invoice.balance) === 0

  return (
    <main className="mx-auto max-w-[848px] space-y-4 px-4 py-6">
      <header className="flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1">
          <h1 className="text-[17px] font-semibold text-fg">
            {doc.business.name} · <span className="num">{doc.number}</span>
          </h1>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-[13px] text-muted">
            {paid ? (
              <Badge tone="success" dot>
                Pagada
              </Badge>
            ) : (
              <>
                <Badge tone={invoice.overdue ? 'danger' : 'warning'} dot>
                  {invoice.overdue ? 'Vencida' : 'Pendiente'}
                </Badge>
                <span className="num">Saldo {formatMoney(invoice.balance, doc.currency)}</span>
              </>
            )}
          </p>
        </div>
        <Button asChild variant="primary">
          <a href={`/f/${token}/document`} download>
            <Download /> Descargar PDF
          </a>
        </Button>
      </header>
      <InvoiceFrame document={doc} state="issued" payment={{ paid: invoice.paid, balance: invoice.balance }} />
    </main>
  )
}
