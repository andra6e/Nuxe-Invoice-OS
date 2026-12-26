'use client'

import { Download, Image as ImageIcon, Pencil, Send, Share2, Trash2 } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import * as React from 'react'
import { useIdempotencyKey } from '@/components/forms/use-action-form'
import { useRun } from '@/components/forms/use-run'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter } from '@/components/ui/dialog'
import { FormError } from '@/components/ui/field'
import { useToast } from '@/components/ui/toast'
import { formatMoney } from '@/lib/format'
import { fetchInvoiceFile, saveFile } from '@/lib/invoice-file'
import { deleteInvoiceDraft, issueInvoice } from '@/server/actions/invoices'
import type { InvoiceDetail } from '@/server/types'
import { InvoiceShare, type ShareContext } from './invoice-share'

type Open = 'issue' | 'delete' | 'share' | null

export function InvoiceActions({
  invoice,
  businessName,
  share,
}: {
  invoice: InvoiceDetail
  businessName: string
  /** Sin él, la persona no puede compartir esta factura. */
  share: ShareContext | null
}) {
  const [open, setOpen] = React.useState<Open>(null)
  const close = () => setOpen(null)

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {invoice.can.download && (
          <>
            <DownloadButton invoiceId={invoice.id} format="pdf" />
            <DownloadButton invoiceId={invoice.id} format="png" />
          </>
        )}
        {share && (
          <Button onClick={() => setOpen('share')}>
            <Share2 /> Compartir
          </Button>
        )}
        {invoice.can.edit && (
          <Button asChild>
            <Link href={`/invoices/${invoice.id}/edit`}>
              <Pencil /> Editar
            </Link>
          </Button>
        )}
        {invoice.can.delete && (
          <Button variant="ghost" onClick={() => setOpen('delete')}>
            <Trash2 /> Eliminar
          </Button>
        )}
        {invoice.can.issue && (
          <Button variant="primary" onClick={() => setOpen('issue')}>
            <Send /> Emitir
          </Button>
        )}
      </div>

      {open === 'issue' && <IssueDialog invoice={invoice} businessName={businessName} onClose={close} />}
      {open === 'delete' && <DeleteDialog invoice={invoice} onClose={close} />}
      {open === 'share' && share && <InvoiceShare invoice={invoice} context={share} onClose={close} />}
    </>
  )
}

function DownloadButton({ invoiceId, format }: { invoiceId: string; format: 'pdf' | 'png' }) {
  const router = useRouter()
  const toast = useToast()
  const [pending, setPending] = React.useState(false)
  async function download() {
    setPending(true)
    try {
      await saveFile(await fetchInvoiceFile(invoiceId, format))
      router.refresh() // El historial ya la tiene anotada.
    } catch {
      toast.error('No se pudo descargar el documento. Inténtalo de nuevo')
    }
    setPending(false)
  }
  return (
    <Button loading={pending} onClick={download} aria-label={`Descargar ${format.toUpperCase()}`}>
      {format === 'pdf' ? <Download /> : <ImageIcon />} {format.toUpperCase()}
    </Button>
  )
}

function IssueDialog({
  invoice,
  businessName,
  onClose,
}: {
  invoice: InvoiceDetail
  businessName: string
  onClose: () => void
}) {
  const [key] = useIdempotencyKey()
  const { run, pending, error } = useRun()
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        title="Emitir factura"
        description={
          invoice.number
            ? `Sale como ${invoice.number}. Para corregirla, vuelve a ponerla «Sin enviar».`
            : `Toma el siguiente número de ${businessName}. Para corregirla, vuelve a ponerla «Sin enviar».`
        }
      >
        <FormError message={error} />
        <dl className="space-y-1.5 text-[13px]">
          <div className="flex justify-between gap-4">
            <dt className="text-muted">Cliente</dt>
            <dd className="text-fg">{invoice.document.client.name}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted">Total</dt>
            <dd className="num font-semibold text-fg">{formatMoney(invoice.total, invoice.currency)}</dd>
          </div>
        </dl>
        {!invoice.service_period_start && (
          <p className="mt-3 rounded-[10px] border border-expense/30 bg-expense-soft px-3 py-2 text-[13px] text-expense">
            No tiene período de servicio: contará en el mes de su emisión.
          </p>
        )}
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            variant="primary"
            loading={pending}
            onClick={() => run(() => issueInvoice(invoice.id, invoice.version, key), onClose)}
          >
            Emitir
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function DeleteDialog({ invoice, onClose }: { invoice: InvoiceDetail; onClose: () => void }) {
  const router = useRouter()
  const { run, pending, error } = useRun()
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent title="Eliminar factura" description="Queda constancia en la auditoría.">
        <FormError message={error} />
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            variant="danger"
            loading={pending}
            onClick={() =>
              run(
                () => deleteInvoiceDraft(invoice.id),
                () => router.replace('/invoices'),
              )
            }
          >
            Eliminar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
