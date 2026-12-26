'use client'

import { Wand2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input, NativeSelect } from '@/components/ui/field'
import { formatDate, formatMoney, formatRate } from '@/lib/format'
import { appliedAmount, compareAmounts, subtractAmounts, suggestSplit, sumAmounts } from '@/lib/payment-calc'
import type { AllocationInput } from '@/lib/schemas'
import type { CurrencyOption, OpenInvoice, RateOption } from '@/server/types'

/** Una fila del reparto: cuánto del cobro va a una factura y, si la moneda es otra, con qué tasa. */
export type AllocationDraft = {
  invoiceId: string
  selected: boolean
  amount: string
  /** Tasa registrada elegida, o «manual» para escribirla (requiere fx.override). */
  rateId: string | 'manual' | null
  rate: string
  rateBase: string
}

export const emptyDraft = (invoiceId: string): AllocationDraft => ({
  invoiceId,
  selected: false,
  amount: '',
  rateId: null,
  rate: '',
  rateBase: '',
})

export function decimalsOf(currencies: CurrencyOption[], code: string) {
  return currencies.find((c) => c.code === code)?.decimals ?? 2
}

/** Tasas registradas entre las dos monedas, en cualquier sentido. */
export function ratesFor(rates: RateOption[], a: string, b: string) {
  return rates.filter((r) => (r.base === a && r.quote === b) || (r.base === b && r.quote === a))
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
        exchange_rate_id: cross && d.rateId && d.rateId !== 'manual' ? d.rateId : null,
        rate: cross && d.rateId === 'manual' ? d.rate.trim() || null : null,
        rate_base: cross && d.rateId === 'manual' ? d.rateBase || null : null,
      }
    })
}

/** Tasa efectiva de una fila (registrada o manual), para la vista previa. */
function rateOf(d: AllocationDraft, rates: RateOption[]) {
  if (d.rateId === 'manual') return { rate: d.rate, base: d.rateBase }
  const r = rates.find((x) => x.id === d.rateId)
  return r ? { rate: r.rate, base: r.base } : null
}

export function AllocationEditor({
  invoices,
  drafts,
  onChange,
  currency,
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
          const options = cross ? ratesFor(rates, currency, inv.currency) : []
          const blocked = cross && options.length === 0 && !canManualRate
          const di = decimalsOf(currencies, inv.currency)
          const r = cross ? rateOf(d, rates) : null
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
                        rateId: selected && cross && !d.rateId ? (options[0]?.id ?? 'manual') : d.rateId,
                        rateBase: d.rateBase || inv.currency,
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
                      Vence {formatDate(inv.due_date)} · Saldo {formatMoney(inv.balance, inv.currency)} de{' '}
                      {formatMoney(inv.total, inv.currency)}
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
                <div className="mt-2 flex flex-wrap items-center gap-2 pl-7 text-xs">
                  <label htmlFor={`${idBase}-rate`} className="text-muted">
                    Tasa
                  </label>
                  <NativeSelect
                    id={`${idBase}-rate`}
                    value={d.rateId ?? ''}
                    onChange={(e) => set(inv.id, { rateId: e.target.value || null })}
                    className="h-8 w-auto min-w-[220px] text-xs"
                    disabled={disabled}
                  >
                    {options.map((o) => (
                      <option key={o.id} value={o.id}>
                        1 {o.base} = {formatRate(o.rate)} {o.quote} · {formatDate(o.effective_date)}
                      </option>
                    ))}
                    {canManualRate && <option value="manual">Escribir otra tasa…</option>}
                  </NativeSelect>
                  {d.rateId === 'manual' && (
                    <>
                      <span className="text-muted">1</span>
                      <NativeSelect
                        aria-label="Moneda base de la tasa"
                        value={d.rateBase || inv.currency}
                        onChange={(e) => set(inv.id, { rateBase: e.target.value })}
                        className="h-8 w-auto text-xs"
                        disabled={disabled}
                      >
                        <option value={inv.currency}>{inv.currency}</option>
                        <option value={currency}>{currency}</option>
                      </NativeSelect>
                      <span className="text-muted">=</span>
                      <Input
                        aria-label="Valor de la tasa"
                        value={d.rate}
                        onChange={(e) => set(inv.id, { rate: e.target.value })}
                        inputMode="decimal"
                        placeholder="26.45"
                        className="num h-8 w-28 text-xs"
                        disabled={disabled}
                      />
                      <span className="text-muted">
                        {(d.rateBase || inv.currency) === currency ? inv.currency : currency}
                      </span>
                    </>
                  )}
                  {applied && (
                    <span className={over ? 'text-danger' : 'text-muted'}>
                      → aplica <strong className="num">{formatMoney(applied, inv.currency)}</strong>
                    </span>
                  )}
                </div>
              )}
              {d.selected && d.rateId === 'manual' && cross && (
                <p className="mt-1 pl-7 text-xs text-subtle">
                  La tasa queda registrada con la fecha del cobro y fuente manual.
                </p>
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
