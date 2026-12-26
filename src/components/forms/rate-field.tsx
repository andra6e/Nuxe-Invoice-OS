'use client'

import { Input, NativeSelect } from '@/components/ui/field'
import { formatDate, formatRate } from '@/lib/format'
import { isStaleRate, ratesFor } from '@/lib/rates'
import type { RateOption } from '@/server/types'

/** Tasa de una operación en otra moneda: una registrada o «manual» para escribirla (requiere fx.override). */
export type RateChoice = { rateId: string | 'manual' | null; rate: string; rateBase: string }

export const EMPTY_RATE: RateChoice = { rateId: null, rate: '', rateBase: '' }

/** Primera elección: la vigente en esa fecha; si no hay ninguna, escribirla. */
export const defaultRate = (rates: RateOption[], from: string, to: string, date: string): RateChoice => ({
  rateId: ratesFor(rates, from, to, date)[0]?.id ?? 'manual',
  rate: '',
  rateBase: to,
})

/** Tasa elegida, para la vista previa. */
export function chosenRate(c: RateChoice, rates: RateOption[]) {
  if (c.rateId === 'manual') return { rate: c.rate, base: c.rateBase }
  const r = rates.find((x) => x.id === c.rateId)
  return r ? { rate: r.rate, base: r.base } : null
}

/** Lo que espera la base: una tasa registrada o una escrita, nunca las dos. */
export const rateInput = (c: RateChoice) => ({
  exchange_rate_id: c.rateId && c.rateId !== 'manual' ? c.rateId : null,
  rate: c.rateId === 'manual' ? c.rate.trim() || null : null,
  rate_base: c.rateId === 'manual' ? c.rateBase || null : null,
})

export function RateField({
  id,
  from,
  to,
  date,
  rates,
  value,
  onChange,
  canManual,
  disabled,
  children,
}: {
  id: string
  /** Moneda de lo pagado. */
  from: string
  /** Moneda del documento que se salda. */
  to: string
  date: string
  rates: RateOption[]
  value: RateChoice
  onChange: (patch: Partial<RateChoice>) => void
  canManual: boolean
  disabled?: boolean
  /** Resultado de aplicar la tasa. */
  children?: React.ReactNode
}) {
  const options = ratesFor(rates, from, to, date, value.rateId)
  const chosen = options.find((o) => o.id === value.rateId)
  const base = value.rateBase || to
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <label htmlFor={id} className="text-muted">
          Tasa
        </label>
        <NativeSelect
          id={id}
          value={value.rateId ?? ''}
          onChange={(e) => onChange({ rateId: e.target.value || null })}
          className="h-8 w-auto min-w-[220px] text-xs"
          disabled={disabled}
        >
          {!value.rateId && <option value="">Elige una tasa</option>}
          {options.map((o) => (
            <option key={o.id} value={o.id}>
              1 {o.base} = {formatRate(o.rate)} {o.quote} · {formatDate(o.effective_date)}
            </option>
          ))}
          {canManual && <option value="manual">Escribir otra tasa…</option>}
        </NativeSelect>
        {value.rateId === 'manual' && (
          <>
            <span className="text-muted">1</span>
            <NativeSelect
              aria-label="Moneda base de la tasa"
              value={base}
              onChange={(e) => onChange({ rateBase: e.target.value })}
              className="h-8 w-auto text-xs"
              disabled={disabled}
            >
              <option value={to}>{to}</option>
              <option value={from}>{from}</option>
            </NativeSelect>
            <span className="text-muted">=</span>
            <Input
              aria-label="Valor de la tasa"
              value={value.rate}
              onChange={(e) => onChange({ rate: e.target.value })}
              inputMode="decimal"
              placeholder="0.00"
              className="num h-8 w-28 text-xs"
              disabled={disabled}
            />
            <span className="text-muted">{base === from ? to : from}</span>
          </>
        )}
        {children}
      </div>
      {value.rateId === 'manual' && (
        <p className="mt-1 text-xs text-subtle">La tasa queda registrada con la fecha del pago y fuente manual.</p>
      )}
      {chosen && chosen.effective_date > date && (
        <p className="mt-1 text-xs text-expense">
          Tasa del {formatDate(chosen.effective_date)}, posterior a la fecha del pago.
        </p>
      )}
      {chosen && isStaleRate(chosen.effective_date, date) && (
        <p className="mt-1 text-xs text-expense">
          Tasa del {formatDate(chosen.effective_date)}, no actualizada a la fecha del pago.
        </p>
      )}
    </div>
  )
}
