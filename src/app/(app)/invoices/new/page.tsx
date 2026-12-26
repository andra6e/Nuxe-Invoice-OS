import { ChevronLeft, FileText } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { z } from 'zod'
import { InvoiceEditor } from '@/components/invoices/invoice-editor'
import { Panel, PanelHeader } from '@/components/ui/panel'
import { can } from '@/lib/permissions'
import { getInvoiceOptions } from '@/server/queries'
import { requireAppContext } from '@/server/session'

export const metadata: Metadata = { title: 'Nueva factura' }

type SearchParams = Promise<{ negocio?: string; cliente?: string }>

export default async function NewInvoicePage({ searchParams }: { searchParams: SearchParams }) {
  const { businesses, scope } = await requireAppContext()
  const writable = businesses.filter((b) => b.active && can(b.permissions, 'invoices.write_draft'))
  if (writable.length === 0) notFound()

  const { negocio, cliente } = await searchParams
  const business =
    writable.find((b) => b.slug === negocio) ??
    writable.find((b) => b.id === scope?.id) ??
    (writable.length === 1 ? writable[0] : null)

  // Con varios negocios hay que decir cuál factura: cada uno numera y cobra por su cuenta.
  if (!business) {
    return (
      <Panel className="mx-auto max-w-xl">
        <PanelHeader icon={<FileText />} title="Nueva factura" description="¿Qué negocio factura?" />
        <ul className="border-t border-border">
          {writable.map((b) => (
            <li key={b.id} className="border-b border-border last:border-0">
              <Link
                href={`/invoices/new?negocio=${b.slug}${cliente ? `&cliente=${encodeURIComponent(cliente)}` : ''}`}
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
  if (negocio && negocio !== business.slug) redirect('/invoices/new')

  const options = await getInvoiceOptions(business.id)
  const clientId = z.uuid().safeParse(cliente).success ? cliente : undefined

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/invoices" className="inline-flex items-center gap-1 text-[13px] text-muted hover:text-fg">
          <ChevronLeft className="size-4" aria-hidden /> Facturas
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
                <Link key={b.id} href={`/invoices/new?negocio=${b.slug}`} className="text-accent hover:underline">
                  Cambiar a {b.name}
                </Link>
              ))}
          </span>
        )}
      </div>
      <InvoiceEditor key={business.id} options={options} initialClientId={clientId} />
    </div>
  )
}
