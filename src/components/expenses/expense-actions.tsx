'use client'

import { Ban, Check, Paperclip, Pencil, Wallet } from 'lucide-react'
import Link from 'next/link'
import * as React from 'react'
import { useIdempotencyKey } from '@/components/forms/use-action-form'
import { chosenRate, defaultRate, EMPTY_RATE, RateField, rateInput } from '@/components/forms/rate-field'
import { ReceiptInput } from '@/components/forms/receipt-input'
import { useRun } from '@/components/forms/use-run'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter } from '@/components/ui/dialog'
import { Field, FormError, Input, NativeSelect, Textarea } from '@/components/ui/field'
import { formatMoney } from '@/lib/format'
import { appliedAmount, compareAmounts } from '@/lib/payment-calc'
import { ratesFor } from '@/lib/rates'
import { confirmExpense, recordDisbursement, voidDisbursement, voidExpense } from '@/server/actions/expenses'
import type { Disbursement, ExpenseDetail, ExpenseOptions } from '@/server/types'

type Open = 'pay' | 'void' | 'confirm' | null

export function ExpenseActions({
  expense,
  options,
}: {
  expense: ExpenseDetail
  /** Solo si se puede pagar. */
  options: ExpenseOptions | null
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
      {open === 'pay' && options && <PayDialog expense={expense} options={options} onClose={close} />}
      {open === 'void' && <VoidExpenseDialog expense={expense} onClose={close} />}
      {open === 'confirm' && <ConfirmDialog expense={expense} onClose={close} />}
    </>
  )
}

function PayDialog({
  expense,
  options,
  onClose,
}: {
  expense: ExpenseDetail
  options: ExpenseOptions
  onClose: () => void
}) {
  const { methods, today, rates } = options
  const [key] = useIdempotencyKey()
  const { run, pending, error } = useRun()
  const [amount, setAmount] = React.useState(expense.pending)
  const [date, setDate] = React.useState(today)
  const [methodId, setMethodId] = React.useState(methods[0]?.id ?? '')
  const [reference, setReference] = React.useState('')
  const [receipt, setReceipt] = React.useState<string | null>(null)
  const [currency, setCurrency] = React.useState(expense.currency)
  const [rate, setRate] = React.useState(EMPTY_RATE)
  const cross = currency !== expense.currency
  // Solo se ofrecen las monedas que esta persona puede convertir: con tasa registrada o escribiéndola.
  const currencies = options.currencies.filter(
    (c) =>
      c.code === expense.currency ||
      options.can.manual_rate ||
      ratesFor(rates, c.code, expense.currency, date).length > 0,
  )
  const chosen = chosenRate(rate, rates)
  const applied = cross
    ? appliedAmount({
        amount,
        paymentCurrency: currency,
        paymentDecimals: options.currencies.find((c) => c.code === currency)?.decimals ?? 2,
        invoiceCurrency: expense.currency,
        invoiceDecimals: expense.decimals,
        rate: chosen?.rate,
        rateBase: chosen?.base,
      })
    : null
  const over = applied !== null && compareAmounts(applied, expense.pending, expense.decimals) === 1
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        title="Registrar pago"
        description={`Quedan ${formatMoney(expense.pending, expense.currency)} por pagar. El pago cuenta en la caja en su fecha y en la moneda en que salió.`}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault()
            run(
              () =>
                recordDisbursement(expense.id, key, {
                  amount: amount.trim(),
                  currency,
                  ...rateInput(cross ? rate : EMPTY_RATE),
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
            <Field label="Moneda del pago" htmlFor="disb-currency">
              <NativeSelect
                id="disb-currency"
                value={currency}
                onChange={(e) => {
                  const next = e.target.value
                  setCurrency(next)
                  setAmount(next === expense.currency ? expense.pending : '')
                  setRate(next === expense.currency ? EMPTY_RATE : defaultRate(rates, next, expense.currency, date))
                }}
              >
                {currencies.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} · {c.name}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label={`Importe (${currency})`} htmlFor="disb-amount">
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
          {cross && (
            <div className="rounded-xl border border-border bg-surface-2/40 px-3 py-2.5">
              <RateField
                id="disb-rate"
                from={currency}
                to={expense.currency}
                date={date}
                rates={rates}
                value={rate}
                onChange={(patch) => setRate((r) => ({ ...r, ...patch }))}
                canManual={options.can.manual_rate}
                disabled={pending}
              >
                {applied && (
                  <span className={over ? 'text-danger' : 'text-muted'} role={over ? 'alert' : undefined}>
                    → salda <strong className="num">{formatMoney(applied, expense.currency)}</strong>
                    {over && ', más de lo pendiente'}
                  </span>
                )}
              </RateField>
            </div>
          )}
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
            <Button
              type="submit"
              variant="primary"
              loading={pending}
              disabled={!amount.trim() || over || (cross && !applied)}
            >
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
