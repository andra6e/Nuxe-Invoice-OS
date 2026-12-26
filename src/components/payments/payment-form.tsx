'use client'

import { HandCoins, LoaderCircle } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import * as React from 'react'
import { useIdempotencyKey } from '@/components/forms/use-action-form'
import { ReceiptInput } from '@/components/forms/receipt-input'
import { Button } from '@/components/ui/button'
import { Field, FormError, Input, NativeSelect, Textarea } from '@/components/ui/field'
import { Panel, PanelHeader } from '@/components/ui/panel'
import { useToast } from '@/components/ui/toast'
import type { FieldErrors } from '@/lib/action'
import { formatMoney } from '@/lib/format'
import { compareAmounts, subtractAmounts, suggestSplit, sumAmounts, toUnits } from '@/lib/payment-calc'
import { loadOpenInvoices, recordPayment } from '@/server/actions/payments'
import type { OpenInvoice, PaymentOptions } from '@/server/types'
import { AllocationEditor, decimalsOf, draftsToInput, emptyDraft, type AllocationDraft } from './allocation-editor'

export function PaymentForm({
  options,
  initialClientId,
  initialInvoiceId,
  initialInvoices,
}: {
  options: PaymentOptions
  initialClientId?: string
  initialInvoiceId?: string
  initialInvoices: OpenInvoice[]
}) {
  const router = useRouter()
  const toast = useToast()
  const [key] = useIdempotencyKey()
  const preset = initialInvoices.find((i) => i.id === initialInvoiceId)

  const [clientId, setClientId] = React.useState(initialClientId ?? '')
  const [currency, setCurrency] = React.useState(preset?.currency ?? options.business.base_currency)
  const [amount, setAmount] = React.useState(preset?.balance ?? '')
  const [date, setDate] = React.useState(options.today)
  const [methodId, setMethodId] = React.useState(options.methods[0]?.id ?? '')
  const [reference, setReference] = React.useState('')
  const [notes, setNotes] = React.useState('')
  const [receipt, setReceipt] = React.useState<string | null>(null)
  const [invoices, setInvoices] = React.useState(initialInvoices)
  const [drafts, setDrafts] = React.useState<AllocationDraft[]>(() =>
    initialInvoices.map((i) =>
      i.id === preset?.id ? { ...emptyDraft(i.id), selected: true, amount: i.balance } : emptyDraft(i.id),
    ),
  )
  // Mientras nadie escriba el reparto a mano, sigue al importe: así un abono menor que el saldo no se bloquea.
  const [byHand, setByHand] = React.useState(false)
  const [loading, startLoading] = React.useTransition()
  const [pending, startSubmit] = React.useTransition()
  const [error, setError] = React.useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = React.useState<FieldErrors>({})

  const dp = decimalsOf(options.currencies, currency)
  const selected = drafts.filter((d) => d.selected && d.amount.trim())
  const allocated = sumAmounts(
    selected.map((d) => d.amount.trim()),
    dp,
  )
  const validAmount = toUnits(amount, dp) !== null
  const left = validAmount && allocated !== null ? subtractAmounts(amount, allocated, dp) : null
  const overAllocated = left !== null && compareAmounts(left, '0', dp) === -1

  /** Reparte el importe entre las facturas ya elegidas, sin pasar del saldo de cada una. */
  function fit(value: string) {
    const chosen = invoices.filter(
      (i) => i.currency === currency && drafts.some((d) => d.invoiceId === i.id && d.selected),
    )
    const split = suggestSplit(value, dp, chosen)
    setDrafts((list) =>
      list.map((d) =>
        chosen.some((i) => i.id === d.invoiceId)
          ? { ...d, amount: split.find((x) => x.id === d.invoiceId)?.amount ?? '' }
          : d,
      ),
    )
  }

  function changeAmount(value: string) {
    setAmount(value)
    if (!byHand) fit(value.trim())
  }

  function changeDrafts(next: AllocationDraft[]) {
    const typed = next.some((d, i) => d.selected && drafts[i]?.selected && d.amount !== drafts[i]!.amount)
    if (typed) setByHand(true)
    setDrafts(next)
  }

  function changeClient(id: string) {
    setClientId(id)
    setByHand(false)
    setInvoices([])
    setDrafts([])
    if (!id || !options.can.allocate) return
    startLoading(async () => {
      const list = await loadOpenInvoices(options.business.id, id)
      setInvoices(list)
      setDrafts(list.map((i) => emptyDraft(i.id)))
    })
  }

  function changeCurrency(code: string) {
    setCurrency(code)
    // Los importes del reparto se escriben en la moneda del cobro: al cambiarla se empieza de nuevo.
    setDrafts(invoices.map((i) => emptyDraft(i.id)))
  }

  function submit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setFieldErrors({})
    if (overAllocated) return setError('Lo asignado supera el importe del cobro')
    startSubmit(async () => {
      const result = await recordPayment(options.business.id, key, {
        client_id: clientId,
        currency,
        amount: amount.trim(),
        payment_date: date,
        method_id: methodId || null,
        reference,
        notes,
        receipt_path: receipt,
        allocations: draftsToInput(drafts, invoices, currency),
      })
      if (!result) return
      if (!result.ok) {
        setFieldErrors(result.fieldErrors ?? {})
        return setError(result.fieldErrors ? 'Revisa los campos marcados' : result.error)
      }
      if (result.message) toast.success(result.message)
      router.push(`/payments/${result.data.id}`)
    })
  }

  if (options.clients.length === 0) {
    return (
      <Panel className="mx-auto max-w-xl">
        <PanelHeader icon={<HandCoins />} title="Registrar cobro" />
        <p className="border-t border-border px-5 py-4 text-[13px] text-muted">
          {options.business.name} todavía no tiene clientes activos.{' '}
          <Link href="/clients" className="text-accent hover:underline">
            Agrega uno
          </Link>{' '}
          para registrar sus cobros.
        </p>
      </Panel>
    )
  }

  const fe = fieldErrors
  return (
    <form
      onSubmit={submit}
      noValidate
      className="grid items-start grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]"
    >
      <div className="space-y-4">
        <Panel>
          <PanelHeader
            icon={<HandCoins />}
            title="Datos del cobro"
            description="El dinero que entró: se guarda con su moneda y su fecha de cobro."
          />
          <div className="grid gap-4 border-t border-border px-5 py-4 sm:grid-cols-2">
            <FormError message={error} />
            <Field label="Cliente" htmlFor="pay-client" error={fe.client_id} className="sm:col-span-2">
              <NativeSelect
                id="pay-client"
                value={clientId}
                onChange={(e) => changeClient(e.target.value)}
                aria-invalid={fe.client_id ? true : undefined}
                autoFocus={!clientId}
              >
                <option value="">Elige un cliente</option>
                {options.clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <div className="grid grid-cols-[110px_1fr] gap-2">
              <Field label="Moneda" htmlFor="pay-currency" error={fe.currency}>
                <NativeSelect id="pay-currency" value={currency} onChange={(e) => changeCurrency(e.target.value)}>
                  {options.currencies.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              <Field label="Importe recibido" htmlFor="pay-amount" error={fe.amount}>
                <Input
                  id="pay-amount"
                  value={amount}
                  onChange={(e) => changeAmount(e.target.value)}
                  inputMode="decimal"
                  placeholder="0.00"
                  className="num"
                  aria-invalid={fe.amount ? true : undefined}
                />
              </Field>
            </div>
            <Field
              label="Fecha del cobro"
              htmlFor="pay-date"
              error={fe.payment_date}
              hint="Cuenta en el flujo de caja de este día"
            >
              <Input
                id="pay-date"
                type="date"
                value={date}
                max={options.today}
                onChange={(e) => setDate(e.target.value)}
                className="num"
              />
            </Field>
            <Field label="Método" htmlFor="pay-method">
              <NativeSelect id="pay-method" value={methodId} onChange={(e) => setMethodId(e.target.value)}>
                <option value="">Sin indicar</option>
                {options.methods.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label="Referencia" htmlFor="pay-ref" error={fe.reference} hint="Número de transferencia, recibo…">
              <Input id="pay-ref" value={reference} onChange={(e) => setReference(e.target.value)} maxLength={120} />
            </Field>
            <Field label="Notas" htmlFor="pay-notes" error={fe.notes} className="sm:col-span-2">
              <Textarea
                id="pay-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                maxLength={2000}
                rows={2}
              />
            </Field>
            <Field label="Comprobante" htmlFor="pay-receipt" error={fe.receipt_path} className="sm:col-span-2">
              <ReceiptInput
                id="pay-receipt"
                businessId={options.business.id}
                folder="payments"
                value={receipt}
                onChange={setReceipt}
                disabled={pending}
              />
            </Field>
          </div>
        </Panel>

        {options.can.allocate && (
          <Panel>
            <PanelHeader
              title="Aplicar a facturas"
              description="Lo que no asignes queda como saldo a favor del cliente."
              actions={
                loading ? <LoaderCircle className="size-4 animate-spin text-subtle" aria-label="Cargando" /> : null
              }
            />
            {!clientId ? (
              <p className="border-t border-border px-5 py-4 text-[13px] text-muted">Elige primero el cliente.</p>
            ) : loading ? null : (
              <AllocationEditor
                invoices={invoices}
                drafts={drafts}
                onChange={changeDrafts}
                currency={currency}
                date={date}
                available={validAmount ? amount.trim() : '0'}
                currencies={options.currencies}
                rates={options.rates}
                canManualRate={options.can.manual_rate}
                disabled={pending}
              />
            )}
          </Panel>
        )}
      </div>

      <Panel className="xl:sticky xl:top-20">
        <PanelHeader title="Resumen" />
        <dl className="space-y-2.5 border-t border-border px-5 py-4 text-[13px]">
          <div className="flex justify-between gap-4">
            <dt className="text-muted">Recibido</dt>
            <dd className="num text-fg">{validAmount ? formatMoney(amount, currency) : '—'}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted">Aplicado a facturas</dt>
            <dd className="num text-fg">{allocated !== null ? formatMoney(allocated, currency) : '—'}</dd>
          </div>
          <div className="flex justify-between gap-4 border-t border-border pt-2.5">
            <dt className="text-muted">Saldo a favor</dt>
            <dd className={`num font-semibold ${overAllocated ? 'text-danger' : 'text-fg'}`}>
              {left !== null ? formatMoney(left, currency) : '—'}
            </dd>
          </div>
        </dl>
        {overAllocated && (
          <div role="alert" className="flex items-center justify-between gap-2 px-5 pb-3 text-xs text-danger">
            Lo asignado supera el importe del cobro.
            <Button
              type="button"
              size="sm"
              onClick={() => {
                setByHand(false)
                fit(amount.trim())
              }}
            >
              Ajustar
            </Button>
          </div>
        )}
        <div className="border-t border-border px-5 py-4">
          <Button
            type="submit"
            variant="primary"
            className="w-full"
            loading={pending}
            disabled={!clientId || overAllocated}
          >
            Registrar cobro
          </Button>
        </div>
      </Panel>
    </form>
  )
}
