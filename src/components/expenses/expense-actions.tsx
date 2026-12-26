'use client'

import { Ban, Check, Paperclip, Pencil, Wallet } from 'lucide-react'
import Link from 'next/link'
import * as React from 'react'
import { useIdempotencyKey } from '@/components/forms/use-action-form'
import { ReceiptInput } from '@/components/forms/receipt-input'
import { useRun } from '@/components/forms/use-run'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter } from '@/components/ui/dialog'
import { Field, FormError, Input, NativeSelect, Textarea } from '@/components/ui/field'
import { formatMoney } from '@/lib/format'
import { confirmExpense, recordDisbursement, voidDisbursement, voidExpense } from '@/server/actions/expenses'
import type { Disbursement, ExpenseDetail, PaymentMethod } from '@/server/types'

type Open = 'pay' | 'void' | 'confirm' | null

export function ExpenseActions({
  expense,
  methods,
  today,
}: {
  expense: ExpenseDetail
  methods: PaymentMethod[]
  today: string
}) {
  const [open, setOpen] = React.useState<Open>(null)
  const close = () => setOpen(null)
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {expense.has_receipt && (
          <Button asChild>
            <a href={`/receipts/expense/${expense.id}`} target="_blank" rel="noreferrer">
              <Paperclip /> Comprobante
            </a>
          </Button>
        )}
        {expense.can.edit && (
          <Button asChild>
            <Link href={`/expenses/${expense.id}/edit`}>
              <Pencil /> Editar
            </Link>
          </Button>
        )}
        {expense.can.void && (
          <Button variant="danger" onClick={() => setOpen('void')}>
            <Ban /> Anular
          </Button>
        )}
        {expense.can.confirm && (
          <Button variant="primary" onClick={() => setOpen('confirm')}>
            <Check /> Confirmar
          </Button>
        )}
        {expense.can.disburse && (
          <Button variant="primary" onClick={() => setOpen('pay')}>
            <Wallet /> Registrar pago
          </Button>
        )}
      </div>
      {open === 'pay' && <PayDialog expense={expense} methods={methods} today={today} onClose={close} />}
      {open === 'void' && <VoidExpenseDialog expense={expense} onClose={close} />}
      {open === 'confirm' && <ConfirmDialog expense={expense} onClose={close} />}
    </>
  )
}

function PayDialog({
  expense,
  methods,
  today,
  onClose,
}: {
  expense: ExpenseDetail
  methods: PaymentMethod[]
  today: string
  onClose: () => void
}) {
  const [key] = useIdempotencyKey()
  const { run, pending, error } = useRun()
  const [amount, setAmount] = React.useState(expense.pending)
  const [date, setDate] = React.useState(today)
  const [methodId, setMethodId] = React.useState(methods[0]?.id ?? '')
  const [reference, setReference] = React.useState('')
  const [receipt, setReceipt] = React.useState<string | null>(null)
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        title="Registrar pago"
        description={`Quedan ${formatMoney(expense.pending, expense.currency)} por pagar. El pago va en ${expense.currency} y cuenta en la caja en su fecha.`}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault()
            run(
              () =>
                recordDisbursement(expense.id, key, {
                  amount: amount.trim(),
                  payment_date: date,
                  method_id: methodId || null,
                  reference,
                  receipt_path: receipt,
                }),
              onClose,
            )
          }}
          className="space-y-3"
        >
          <FormError message={error} />
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={`Importe (${expense.currency})`} htmlFor="disb-amount">
              <Input
                id="disb-amount"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                inputMode="decimal"
                className="num"
                autoFocus
              />
            </Field>
            <Field label="Fecha del pago" htmlFor="disb-date">
              <Input
                id="disb-date"
                type="date"
                value={date}
                max={today}
                onChange={(e) => setDate(e.target.value)}
                className="num"
              />
            </Field>
            <Field label="Método" htmlFor="disb-method">
              <NativeSelect id="disb-method" value={methodId} onChange={(e) => setMethodId(e.target.value)}>
                <option value="">Sin indicar</option>
                {methods.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label="Referencia" htmlFor="disb-ref">
              <Input id="disb-ref" value={reference} onChange={(e) => setReference(e.target.value)} maxLength={120} />
            </Field>
          </div>
          <Field label="Comprobante" htmlFor="disb-receipt">
            <ReceiptInput
              id="disb-receipt"
              businessId={expense.business_id}
              folder="expenses"
              value={receipt}
              onChange={setReceipt}
              disabled={pending}
            />
          </Field>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" loading={pending} disabled={!amount.trim()}>
              Registrar pago
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function ConfirmDialog({ expense, onClose }: { expense: ExpenseDetail; onClose: () => void }) {
  const { run, pending, error } = useRun()
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        title="Confirmar gasto recurrente"
        description="Revisa importe y fecha: al confirmarlo cuenta en los gastos devengados y ya se le puede registrar el pago."
      >
        <FormError message={error} />
        <p className="num text-[13px] text-fg">
          {expense.description} · <strong>{formatMoney(expense.amount, expense.currency)}</strong>
        </p>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="primary" loading={pending} onClick={() => run(() => confirmExpense(expense.id), onClose)}>
            Confirmar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function VoidExpenseDialog({ expense, onClose }: { expense: ExpenseDetail; onClose: () => void }) {
  const [key] = useIdempotencyKey()
  const [reason, setReason] = React.useState('')
  const { run, pending, error } = useRun()
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        title="Anular gasto"
        description="El gasto se conserva marcado como anulado y deja de contar en los totales."
      >
        <form
          onSubmit={(e) => {
            e.preventDefault()
            run(() => voidExpense(expense.id, reason, key), onClose)
          }}
          className="space-y-3"
        >
          <FormError message={error} />
          <Field label="Motivo" htmlFor="void-expense-reason">
            <Textarea
              id="void-expense-reason"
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
              Anular gasto
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function VoidDisbursementButton({ disbursement, currency }: { disbursement: Disbursement; currency: string }) {
  const [open, setOpen] = React.useState(false)
  const [key] = useIdempotencyKey()
  const [reason, setReason] = React.useState('')
  const { run, pending, error } = useRun()
  return (
    <>
      <Button size="sm" variant="ghost" onClick={() => setOpen(true)}>
        <Ban /> Anular
      </Button>
      {open && (
        <Dialog open onOpenChange={(o) => !o && setOpen(false)}>
          <DialogContent
            title="Anular pago"
            description={`El pago de ${formatMoney(disbursement.amount, currency)} deja de contar y el gasto recupera ese saldo pendiente.`}
          >
            <form
              onSubmit={(e) => {
                e.preventDefault()
                run(
                  () => voidDisbursement(disbursement.id, reason, key),
                  () => setOpen(false),
                )
              }}
              className="space-y-3"
            >
              <FormError message={error} />
              <Field label="Motivo" htmlFor={`void-disb-${disbursement.id}`}>
                <Textarea
                  id={`void-disb-${disbursement.id}`}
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
                  Anular pago
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </>
  )
}
