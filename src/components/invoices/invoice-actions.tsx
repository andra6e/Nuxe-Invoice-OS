'use client'

import { Ban, Check, Copy, Download, Image as ImageIcon, Pencil, Send, Share2, Trash2 } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import * as React from 'react'
import { useIdempotencyKey } from '@/components/forms/use-action-form'
import { useRun } from '@/components/forms/use-run'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter } from '@/components/ui/dialog'
import { Field, FormError, Input, NativeSelect, Textarea } from '@/components/ui/field'
import { useToast } from '@/components/ui/toast'
import { formatDateTime, formatMoney } from '@/lib/format'
import {
  createInvoiceLink,
  deleteInvoiceDraft,
  issueInvoice,
  revokeInvoiceLink,
  voidInvoice,
} from '@/server/actions/invoices'
import type { InvoiceDetail, PublicLink } from '@/server/types'

type Open = 'issue' | 'void' | 'delete' | 'share' | null

export function InvoiceActions({
  invoice,
  businessName,
  timeZone,
}: {
  invoice: InvoiceDetail
  businessName: string
  timeZone: string
}) {
  const [open, setOpen] = React.useState<Open>(null)
  const close = () => setOpen(null)
  const download = `/invoices/${invoice.id}/document`

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {invoice.can.download && (
          <>
            {/* Enlaces normales: es una descarga, no una navegación de la app. */}
            <Button asChild>
              <a href={`${download}?format=pdf`} download>
                <Download /> PDF
              </a>
            </Button>
            <Button asChild>
              <a href={`${download}?format=png`} download>
                <ImageIcon /> PNG
              </a>
            </Button>
          </>
        )}
        {invoice.can.share && (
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
        {invoice.can.void && (
          <Button variant="danger" onClick={() => setOpen('void')}>
            <Ban /> Anular
          </Button>
        )}
        {invoice.can.issue && (
          <Button variant="primary" onClick={() => setOpen('issue')}>
            <Send /> Emitir
          </Button>
        )}
      </div>

      {open === 'issue' && <IssueDialog invoice={invoice} businessName={businessName} onClose={close} />}
      {open === 'void' && <VoidDialog invoice={invoice} onClose={close} />}
      {open === 'delete' && <DeleteDialog invoice={invoice} onClose={close} />}
      {open === 'share' && <ShareDialog invoice={invoice} timeZone={timeZone} onClose={close} />}
    </>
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
        description={`Se asigna el siguiente número de ${businessName} y la factura ya no se podrá editar.`}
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
            No tiene período de servicio. Después de emitirla no se podrá agregar.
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

function VoidDialog({ invoice, onClose }: { invoice: InvoiceDetail; onClose: () => void }) {
  const [key] = useIdempotencyKey()
  const [reason, setReason] = React.useState('')
  const { run, pending, error } = useRun()
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        title={`Anular ${invoice.number}`}
        description="La factura se conserva marcada como anulada, su número no se reutiliza y sus enlaces dejan de funcionar."
      >
        <form
          onSubmit={(e) => {
            e.preventDefault()
            run(() => voidInvoice(invoice.id, reason, key), onClose)
          }}
          className="space-y-3"
        >
          <FormError message={error} />
          <Field label="Motivo" htmlFor="void-reason">
            <Textarea
              id="void-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              maxLength={500}
              rows={3}
              autoFocus
            />
          </Field>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" variant="danger" loading={pending} disabled={reason.trim().length < 3}>
              Anular factura
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function DeleteDialog({ invoice, onClose }: { invoice: InvoiceDetail; onClose: () => void }) {
  const router = useRouter()
  const { run, pending, error } = useRun()
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent title="Eliminar borrador" description="Todavía no tiene número. Queda constancia en la auditoría.">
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

function ShareDialog({
  invoice,
  timeZone,
  onClose,
}: {
  invoice: InvoiceDetail
  timeZone: string
  onClose: () => void
}) {
  const [days, setDays] = React.useState(30)
  const [url, setUrl] = React.useState<string | null>(null)
  const [copied, setCopied] = React.useState(false)
  const toast = useToast()
  const { run, pending, error } = useRun()

  async function copy() {
    try {
      await navigator.clipboard.writeText(url!)
      setCopied(true)
    } catch {
      toast.error('No se pudo copiar. Selecciona el enlace y cópialo a mano')
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        title={`Compartir ${invoice.number}`}
        description="Quien tenga el enlace ve esta factura sin iniciar sesión, hasta que caduque o lo revoques."
      >
        <FormError message={error} />
        {url ? (
          <div className="space-y-2">
            <Field label="Enlace" htmlFor="share-url" hint="Cópialo ahora: por seguridad no se vuelve a mostrar">
              <div className="flex gap-2">
                <Input id="share-url" readOnly value={url} onFocus={(e) => e.target.select()} />
                <Button variant="primary" onClick={copy}>
                  {copied ? <Check /> : <Copy />} {copied ? 'Copiado' : 'Copiar'}
                </Button>
              </div>
            </Field>
          </div>
        ) : (
          <div className="flex items-end gap-2">
            <Field label="Caduca en" htmlFor="share-days" className="flex-1">
              <NativeSelect id="share-days" value={days} onChange={(e) => setDays(Number(e.target.value))}>
                <option value={7}>7 días</option>
                <option value={30}>30 días</option>
                <option value={90}>90 días</option>
                <option value={365}>1 año</option>
              </NativeSelect>
            </Field>
            <Button
              variant="primary"
              loading={pending}
              onClick={() =>
                run(
                  () => createInvoiceLink(invoice.id, days),
                  (data) => setUrl(data.url),
                )
              }
            >
              Crear enlace
            </Button>
          </div>
        )}
        {invoice.links.length > 0 && (
          <ul className="mt-4 divide-y divide-border rounded-[12px] border border-border">
            {invoice.links.map((link) => (
              <LinkRow key={link.id} link={link} timeZone={timeZone} />
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  )
}

function LinkRow({ link, timeZone }: { link: PublicLink; timeZone: string }) {
  const { run, pending, error } = useRun()
  return (
    <li className="flex flex-wrap items-center gap-2 px-3 py-2.5 text-xs">
      <Badge tone={link.active ? 'success' : 'neutral'}>
        {link.active ? 'Activo' : link.revoked_at ? 'Revocado' : 'Caducado'}
      </Badge>
      <span className="min-w-0 flex-1 text-muted">
        Caduca {formatDateTime(link.expires_at, timeZone)} ·{' '}
        {link.access_count === 0
          ? 'sin visitas'
          : `${link.access_count} ${link.access_count === 1 ? 'visita' : 'visitas'}`}
      </span>
      {link.active && (
        <Button size="sm" variant="ghost" loading={pending} onClick={() => run(() => revokeInvoiceLink(link.id))}>
          Revocar
        </Button>
      )}
      {error && <span className="w-full text-danger">{error}</span>}
    </li>
  )
}
