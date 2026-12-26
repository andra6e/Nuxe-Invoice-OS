'use client'

import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import * as React from 'react'
import { PeriodPicker } from '@/components/forms/period-picker'
import { NativeSelect } from '@/components/ui/field'
import { Segmented } from '@/components/ui/segmented'
import { KIND_LABEL, ROW_KINDS, type Basis, type RowKind } from '@/lib/analytics'
import type { Period } from '@/lib/period'

const BASIS_OPTIONS: { value: Basis; label: string }[] = [
  { value: 'servicio', label: 'Servicio' },
  { value: 'emision', label: 'Emisión' },
  { value: 'caja', label: 'Caja' },
]

/** Período, base y moneda de un reporte, siempre en la URL: se comparten, se recargan y se exportan iguales. */
export function ReportFilters({
  period,
  years,
  basis,
  kind,
  currency,
  currencies,
}: {
  period: Period
  years: number[]
  /** Sin ella no se muestra el selector de base. */
  basis?: Basis
  /** En el detalle, qué operaciones se listan. */
  kind?: RowKind
  currency: string
  currencies: { code: string; name: string }[]
}) {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const [pending, start] = React.useTransition()

  function update(changes: Record<string, string | null>) {
    const next = new URLSearchParams(params.toString())
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    next.delete('pagina')
    const qs = next.toString()
    start(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }))
  }

  return (
    <div
      className="no-print flex flex-wrap items-center gap-2"
      role="group"
      aria-label="Filtros del reporte"
      aria-busy={pending}
    >
      {basis && (
        <Segmented
          label="Base del reporte"
          value={basis}
          onChange={(v) => update({ base: v })}
          options={BASIS_OPTIONS}
          className="[&_button]:h-8"
        />
      )}
      {kind && (
        <NativeSelect
          aria-label="Operaciones"
          value={kind}
          onChange={(e) => update({ tipo: e.target.value, categoria: null })}
          className="w-auto max-w-full"
        >
          {ROW_KINDS.map((k) => (
            <option key={k} value={k}>
              {KIND_LABEL[k]}
            </option>
          ))}
        </NativeSelect>
      )}
      <PeriodPicker period={period} years={years} pending={pending} onChange={update} />
      <NativeSelect
        aria-label="Moneda del reporte"
        value={currency}
        onChange={(e) => update({ moneda: e.target.value })}
        className="w-auto"
      >
        {currencies.map((c) => (
          <option key={c.code} value={c.code}>
            {c.code}
          </option>
        ))}
      </NativeSelect>
    </div>
  )
}
