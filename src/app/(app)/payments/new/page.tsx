import { ChevronLeft, HandCoins } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { z } from 'zod'
import { PaymentForm } from '@/components/payments/payment-form'
import { Panel, PanelHeader } from '@/components/ui/panel'
import { can } from '@/lib/permissions'
import { getPaymentOptions, listOpenInvoices } from '@/server/queries'
import { requireAppContext } from '@/server/session'

export const metadata: Metadata = { title: 'Registrar cobro' }

type SearchParams = Promise<{ negocio?: string; cliente?: string; factura?: string }>

export default async function NewPaymentPage({ searchParams }: { searchParams: SearchParams }) {
  const { businesses, scope } = await requireAppContext()
  const writable = businesses.filter((b) => b.active && can(b.permissions, 'payments.record'))
  if (writable.length === 0) notFound()

  const { negocio, cliente, factura } = await searchParams
  const business =
    writable.find((b) => b.slug === negocio) ??
    writable.find((b) => b.id === scope?.id) ??
    (writable.length === 1 ? writable[0] : null)

  // Cada negocio cobra por su cuenta: con varios hay que decir cuál.
  if (!business) {
    return (
      <Panel className="mx-auto max-w-xl">
        <PanelHeader icon={<HandCoins />} title="Registrar cobro" description="¿Qué negocio recibió el dinero?" />
        <ul className="border-t border-border">
          {writable.map((b) => (
            <li key={b.id} className="border-b border-border last:border-0">
              <Link
                href={`/payments/new?negocio=${b.slug}`}
                className="flex items-center gap-3 px-5 py-4 text-[13px] font-medium text-fg hover:bg-surface-2/50"
              >
                <span aria-hidden className="size-2.5 rounded-full" style={{ background: b.accent }} />
                {b.name}
              </Link>
            </li>
          ))}
        </ul>
      </Panel>
    )
  }
  if (negocio && negocio !== business.slug) redirect('/payments/new')

  const options = await getPaymentOptions(business.id)
  if (!options) notFound()
  const clientId =
    z.uuid().safeParse(cliente).success && options.clients.some((c) => c.id === cliente) ? cliente : undefined
  const invoices = clientId && options.can.allocate ? await listOpenInvoices(business.id, clientId) : []
  const invoiceId = z.uuid().safeParse(factura).success ? factura : undefined

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/payments" className="inline-flex items-center gap-1 text-[13px] text-muted hover:text-fg">
          <ChevronLeft className="size-4" aria-hidden /> Pagos
        </Link>
        <span className="text-subtle">/</span>
        <span className="flex items-center gap-2 text-[13px] font-medium text-fg">
          <span aria-hidden className="size-2.5 rounded-full" style={{ background: business.accent }} />
          {business.name}
        </span>
        {writable.length > 1 && (
          <span className="ml-auto flex gap-3 text-xs">
            {writable
              .filter((b) => b.id !== business.id)
              .map((b) => (
                <Link key={b.id} href={`/payments/new?negocio=${b.slug}`} className="text-accent hover:underline">
                  Cambiar a {b.name}
                </Link>
              ))}
          </span>
        )}
      </div>
      <PaymentForm
        key={`${business.id}-${clientId ?? ''}-${invoiceId ?? ''}`}
        options={options}
        initialClientId={clientId}
        initialInvoiceId={invoiceId}
        initialInvoices={invoices}
      />
    </div>
  )
}
