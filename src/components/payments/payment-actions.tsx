'use client'

import { Ban, Link2, Paperclip, Receipt, Undo2 } from 'lucide-react'
import * as React from 'react'
import { useIdempotencyKey } from '@/components/forms/use-action-form'
import { useRun } from '@/components/forms/use-run'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter } from '@/components/ui/dialog'
import { Field, FormError, Input, Textarea } from '@/components/ui/field'
import { formatMoney } from '@/lib/format'
import { compareAmounts, subtractAmounts, sumAmounts } from '@/lib/payment-calc'
import { allocatePayment, recordPaymentFee, reverseAllocation, voidPayment } from '@/server/actions/payments'
import type { OpenInvoice, PaymentDetail, PaymentOptions } from '@/server/types'
import { AllocationEditor, draftsToInput, emptyDraft, type AllocationDraft } from './allocation-editor'

type Open = 'allocate' | 'void' | 'fee' | null

export function PaymentActions({
  payment,
  options,
  invoices,
  openAllocate,
}: {
  payment: PaymentDetail
  /** Solo si se puede asignar (tasas, monedas y permiso de tasa manual). */
  options: PaymentOptions | null
  invoices: OpenInvoice[]
  openAllocate?: boolean
}) {
  const [open, setOpen] = React.useState<Open>(openAllocate && payment.can.allocate && options ? 'allocate' : null)
  const close = () => setOpen(null)
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {payment.has_receipt && (
          <Button asChild>
            <a href={`/receipts/payment/${payment.id}`} target="_blank" rel="noreferrer">
              <Paperclip /> Comprobante
            </a>
          </Button>
        )}
        {payment.can.record_fee && payment.payment_date && (
          <Button onClick={() => setOpen('fee')}>
            <Receipt /> Registrar comisión
          </Button>
        )}
        {payment.can.void && (
          <Button variant="danger" onClick={() => setOpen('void')}>
            <Ban /> Anular
          </Button>
        )}
        {payment.can.allocate && options && (
          <Button variant="primary" onClick={() => setOpen('allocate')}>
            <Link2 /> Aplicar saldo
          </Button>
        )}
      </div>
      {open === 'allocate' && options && (
        <AllocateDialog payment={payment} options={options} invoices={invoices} onClose={close} />
      )}
      {open === 'void' && <VoidPaymentDialog payment={payment} onClose={close} />}
      {open === 'fee' && <FeeDialog payment={payment} onClose={close} />}
    </>
  )
}

function AllocateDialog({
  payment,
  options,
  invoices: open,
  onClose,
}: {
  payment: PaymentDetail
  options: PaymentOptions
  invoices: OpenInvoice[]
  onClose: () => void
}) {
  const [key] = useIdempotencyKey()
  const { run, pending, error } = useRun()
  // Sin fecha no hay tasa que elegir: solo facturas en la misma moneda.
  const invoices = payment.payment_date ? open : open.filter((i) => i.currency === payment.currency)
  const [drafts, setDrafts] = React.useState<AllocationDraft[]>(() => invoices.map((i) => emptyDraft(i.id)))
  const dp = payment.decimals
  const used = sumAmounts(
    drafts.filter((d) => d.selected && d.amount.trim()).map((d) => d.amount.trim()),
    dp,
  )
  const left = used !== null ? subtractAmounts(payment.unallocated, used, dp) : null
  const over = left !== null && compareAmounts(left, '0', dp) === -1
  const items = draftsToInput(drafts, invoices, payment.currency)

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        title="Aplicar saldo a facturas"
        description={`Quedan ${formatMoney(payment.unallocated, payment.currency)} de este cobro sin asignar.`}
        className="sm:max-w-2xl"
      >
        <FormError message={error} />
        <div className="-mx-5 max-h-[55vh] overflow-y-auto">
          <AllocationEditor
            invoices={invoices}
            drafts={drafts}
            onChange={setDrafts}
            currency={payment.currency}
            date={payment.payment_date ?? ''}
            available={payment.unallocated}
            currencies={options.currencies}
            rates={options.rates}
            canManualRate={options.can.manual_rate}
            disabled={pending}
          />
        </div>
        <p className={`mt-3 text-right text-[13px] ${over ? 'text-danger' : 'text-muted'}`}>
          Quedará sin asignar:{' '}
          <strong className="num">{left !== null ? formatMoney(left, payment.currency) : '—'}</strong>
        </p>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            variant="primary"
            loading={pending}
            disabled={items.length === 0 || over}
            onClick={() => run(() => allocatePayment(payment.id, key, items), onClose)}
          >
            Aplicar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function VoidPaymentDialog({ payment, onClose }: { payment: PaymentDetail; onClose: () => void }) {
  const [key] = useIdempotencyKey()
  const [reason, setReason] = React.useState('')
  const { run, pending, error } = useRun()
  const active = payment.allocations.filter((a) => a.status === 'active').length
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        title="Anular cobro"
        description={
          active > 0
            ? `Se revierten sus ${active} ${active === 1 ? 'asignación' : 'asignaciones'} y las facturas recuperan su saldo. El cobro queda registrado como anulado.`
            : 'El cobro queda registrado como anulado y deja de contar en el flujo de caja.'
        }
      >
        <form
          onSubmit={(e) => {
            e.preventDefault()
            run(() => voidPayment(payment.id, reason, key), onClose)
          }}
          className="space-y-3"
        >
          <FormError message={error} />
          <Field label="Motivo" htmlFor="void-payment-reason">
            <Textarea
              id="void-payment-reason"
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
              Anular cobro
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function FeeDialog({ payment, onClose }: { payment: PaymentDetail; onClose: () => void }) {
  const [key] = useIdempotencyKey()
  const { run, pending, error } = useRun()
  const [description, setDescription] = React.useState(
    payment.method_name ? `Comisión ${payment.method_name}` : 'Comisión de cobro',
  )
  const [amount, setAmount] = React.useState('')
  const [paid, setPaid] = React.useState(true)
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        title="Registrar comisión"
        description={`Lo que cobró la plataforma o el banco por este cobro. Se guarda como gasto en ${payment.currency}, con la fecha del cobro y la categoría «Comisiones de cobro».`}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault()
            run(
              () =>
                recordPaymentFee(
                  {
                    id: payment.id,
                    businessId: payment.business_id,
                    date: payment.payment_date ?? '',
                    methodId: payment.method_id,
                  },
                  key,
                  { description, amount: amount.trim(), paid },
                ),
              onClose,
            )
          }}
          className="space-y-3"
        >
          <FormError message={error} />
          <div className="grid gap-3 sm:grid-cols-[1fr_140px]">
            <Field label="Descripción" htmlFor="fee-description">
              <Input
                id="fee-description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={200}
              />
            </Field>
            <Field label={`Importe (${payment.currency})`} htmlFor="fee-amount">
              <Input
                id="fee-amount"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                inputMode="decimal"
                placeholder="0.00"
                className="num"
                autoFocus
              />
            </Field>
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-[13px] text-fg">
            <input
              type="checkbox"
              checked={paid}
              onChange={(e) => setPaid(e.target.checked)}
              className="size-4 accent-[var(--accent)]"
            />
            Ya está pagada (se descontó del cobro)
          </label>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" loading={pending} disabled={!amount.trim() || !description.trim()}>
              Registrar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

/** Revertir una asignación: la factura recupera su saldo y el importe vuelve a quedar sin asignar. */
export function ReverseAllocationButton({ allocation, label }: { allocation: { id: string }; label: string }) {
  const [open, setOpen] = React.useState(false)
  const [key] = useIdempotencyKey()
  const [reason, setReason] = React.useState('')
  const { run, pending, error } = useRun()
  return (
    <>
      <Button size="sm" variant="ghost" onClick={() => setOpen(true)}>
        <Undo2 /> Revertir
      </Button>
      {open && (
        <Dialog open onOpenChange={(o) => !o && setOpen(false)}>
          <DialogContent
            title="Revertir asignación"
            description={`${label}. La factura recupera ese saldo y el importe vuelve a quedar sin asignar en el cobro.`}
          >
            <form
              onSubmit={(e) => {
                e.preventDefault()
                run(
                  () => reverseAllocation(allocation.id, reason, key),
                  () => setOpen(false),
                )
              }}
              className="space-y-3"
            >
              <FormError message={error} />
              <Field label="Motivo" htmlFor={`reverse-${allocation.id}`}>
                <Textarea
                  id={`reverse-${allocation.id}`}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  maxLength={500}
                  rows={3}
                  autoFocus
                />
              </Field>
              <DialogFooter>
                <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                  Cancelar
                </Button>
                <Button type="submit" variant="danger" loading={pending} disabled={reason.trim().length < 3}>
                  Revertir
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </>
  )
}
