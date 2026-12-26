'use client'

import { Wand2 } from 'lucide-react'
import {
  chosenRate,
  defaultRate,
  EMPTY_RATE,
  RateField,
  rateInput,
  type RateChoice,
} from '@/components/forms/rate-field'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/field'
import { formatDate, formatMoney } from '@/lib/format'
import { appliedAmount, compareAmounts, subtractAmounts, suggestSplit, sumAmounts } from '@/lib/payment-calc'
import { ratesFor } from '@/lib/rates'
import type { AllocationInput } from '@/lib/schemas'
import type { CurrencyOption, OpenInvoice, RateOption } from '@/server/types'

/** Una fila del reparto: cuánto del cobro va a una factura y, si la moneda es otra, con qué tasa. */
export type AllocationDraft = RateChoice & { invoiceId: string; selected: boolean; amount: string }

export const emptyDraft = (invoiceId: string): AllocationDraft => ({
  invoiceId,
  selected: false,
  amount: '',
  ...EMPTY_RATE,
})

export function decimalsOf(currencies: CurrencyOption[], code: string) {
  return currencies.find((c) => c.code === code)?.decimals ?? 2
}

/** Lo que se envía a la base: solo las filas elegidas con importe. */
export function draftsToInput(drafts: AllocationDraft[], invoices: OpenInvoice[], currency: string): AllocationInput[] {
  return drafts
    .filter((d) => d.selected && d.amount.trim())
    .map((d) => {
      const inv = invoices.find((i) => i.id === d.invoiceId)
      const cross = !!inv && inv.currency !== currency
      return {
        invoice_id: d.invoiceId,
        amount: d.amount.trim(),
        ...rateInput(cross ? d : EMPTY_RATE),
      }
    })
}

export function AllocationEditor({
  invoices,
  drafts,
  onChange,
  currency,
  date,
  available,
  currencies,
  rates,
  canManualRate,
  disabled,
}: {
  invoices: OpenInvoice[]
  drafts: AllocationDraft[]
  onChange: (drafts: AllocationDraft[]) => void
  /** Moneda del cobro. */
  currency: string
  /** Fecha del cobro: decide qué tasas se proponen. */
  date: string
  /** Lo que queda del cobro por asignar (antes de este reparto). */
  available: string
  currencies: CurrencyOption[]
  rates: RateOption[]
  canManualRate: boolean
  disabled?: boolean
}) {
  const dp = decimalsOf(currencies, currency)
  const sameCurrency = invoices.filter((i) => i.currency === currency)
  /** Lo que queda del cobro después de las filas ya elegidas (todas se escriben en la moneda del cobro). */
  const remaining = () => {
    const used = sumAmounts(
      drafts.filter((d) => d.selected && d.amount.trim()).map((d) => d.amount.trim()),
      dp,
    )
    return (used !== null && subtractAmounts(available, used, dp)) || '0'
  }
  const set = (id: string, patch: Partial<AllocationDraft>) =>
    onChange(drafts.map((d) => (d.invoiceId === id ? { ...d, ...patch } : d)))

  function autoSplit() {
    const split = suggestSplit(available, dp, sameCurrency)
    onChange(
      drafts.map((d) => {
        const s = split.find((x) => x.id === d.invoiceId)
        if (s) return { ...d, selected: true, amount: s.amount }
        const inv = invoices.find((i) => i.id === d.invoiceId)
        return inv?.currency === currency ? { ...d, selected: false, amount: '' } : d
      }),
    )
  }

  if (invoices.length === 0) {
    return (
      <p className="px-5 py-4 text-[13px] text-muted">
        Este cliente no tiene facturas emitidas con saldo. El cobro quedará como saldo a favor y podrás aplicarlo
        después.
      </p>
    )
  }

  return (
    <div>
      {sameCurrency.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 pb-3">
          <p className="text-xs text-subtle">Elige las facturas y cuánto del cobro va a cada una.</p>
          <Button type="button" size="sm" onClick={autoSplit} disabled={disabled || !(Number(available) > 0)}>
            <Wand2 /> Repartir de la más antigua a la más nueva
          </Button>
        </div>
      )}
      <ul className="border-t border-border">
        {invoices.map((inv) => {
          const d = drafts.find((x) => x.invoiceId === inv.id) ?? emptyDraft(inv.id)
          const cross = inv.currency !== currency
          const options = cross ? ratesFor(rates, currency, inv.currency, date) : []
          const blocked = cross && options.length === 0 && !canManualRate
          const di = decimalsOf(currencies, inv.currency)
          const r = cross ? chosenRate(d, rates) : null
          const applied =
            d.selected && d.amount
              ? appliedAmount({
                  amount: d.amount,
                  paymentCurrency: currency,
                  paymentDecimals: dp,
                  invoiceCurrency: inv.currency,
                  invoiceDecimals: di,
                  rate: r?.rate,
                  rateBase: r?.base,
                })
              : null
          const over = applied !== null && compareAmounts(applied, inv.balance, di) === 1
          const idBase = `alloc-${inv.id}`
          return (
            <li key={inv.id} className="border-b border-border px-5 py-3 last:border-0">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
                  <input
                    type="checkbox"
                    className="size-4 shrink-0 accent-[var(--accent)]"
                    checked={d.selected}
                    disabled={disabled || blocked}
                    onChange={(e) => {
                      const selected = e.target.checked
                      const suggestion =
                        selected && !cross && !d.amount
                          ? (suggestSplit(remaining(), dp, [inv])[0]?.amount ?? '')
                          : d.amount
                      set(inv.id, {
                        selected,
                        amount: selected ? suggestion : '',
                        ...(selected && cross && !d.rateId ? defaultRate(rates, currency, inv.currency, date) : {}),
                      })
                    }}
                  />
                  <span className="min-w-0">
                    <span className="num flex flex-wrap items-center gap-2 text-[13px] font-medium text-fg">
                      {inv.number}
                      {inv.overdue && <Badge tone="danger">Vencida</Badge>}
                      {cross && <Badge tone="violet">{inv.currency}</Badge>}
                    </span>
                    <span className="num block text-xs text-muted">
                      {inv.due_date ? `Vence ${formatDate(inv.due_date)}` : 'Sin vencimiento'} · Saldo{' '}
                      {formatMoney(inv.balance, inv.currency)} de {formatMoney(inv.total, inv.currency)}
                    </span>
                  </span>
                </label>
                {d.selected && (
                  <div className="w-36">
                    <label htmlFor={`${idBase}-amount`} className="sr-only">
                      Importe del cobro para {inv.number} en {currency}
                    </label>
                    <Input
                      id={`${idBase}-amount`}
                      value={d.amount}
                      onChange={(e) => set(inv.id, { amount: e.target.value })}
                      inputMode="decimal"
                      placeholder={`0.00 ${currency}`}
                      className="num text-right"
                      disabled={disabled}
                      aria-invalid={over || undefined}
                    />
                  </div>
                )}
              </div>
              {blocked && (
                <p className="mt-2 text-xs text-expense">
                  No hay una tasa registrada entre {currency} y {inv.currency}. Pide que la registren en Monedas y
                  tasas.
                </p>
              )}
              {d.selected && cross && (
                <div className="mt-2 pl-7">
                  <RateField
                    id={`${idBase}-rate`}
                    from={currency}
                    to={inv.currency}
                    date={date}
                    rates={rates}
                    value={d}
                    onChange={(patch) => set(inv.id, patch)}
                    canManual={canManualRate}
                    disabled={disabled}
                  >
                    {applied && (
                      <span className={over ? 'text-danger' : 'text-muted'}>
                        → aplica <strong className="num">{formatMoney(applied, inv.currency)}</strong>
                      </span>
                    )}
                  </RateField>
                </div>
              )}
              {over && (
                <p role="alert" className="mt-1 pl-7 text-xs text-danger">
                  Supera el saldo de la factura ({formatMoney(inv.balance, inv.currency)}).
                </p>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
