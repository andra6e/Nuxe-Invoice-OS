import { ChevronLeft } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { z } from 'zod'
import { InvoiceEditor } from '@/components/invoices/invoice-editor'
import { getInvoice, getInvoiceOptions } from '@/server/queries'
import { requireAppContext } from '@/server/session'

export const metadata: Metadata = { title: 'Editar factura' }

export default async function EditInvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!z.uuid().safeParse(id).success) notFound()
  const [{ org }, invoice] = await Promise.all([requireAppContext(), getInvoice(id)])
  if (!invoice || invoice.organization_id !== org.id) notFound()
  // Una anulada no se edita; una emitida, solo quien puede corregirla.
  if (!invoice.can.edit) redirect(`/invoices/${id}`)
  const options = await getInvoiceOptions(invoice.business_id)

  return (
    <div className="space-y-4">
      <Link href={`/invoices/${id}`} className="inline-flex items-center gap-1 text-[13px] text-muted hover:text-fg">
        <ChevronLeft className="size-4" aria-hidden /> Volver a la factura
      </Link>
      <InvoiceEditor key={invoice.version} options={options} invoice={invoice} />
    </div>
  )
}
