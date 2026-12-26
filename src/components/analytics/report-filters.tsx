'use client'

import { LoaderCircle } from 'lucide-react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import * as React from 'react'
import { Input, NativeSelect } from '@/components/ui/field'
import { Segmented } from '@/components/ui/segmented'
import { KIND_LABEL, ROW_KINDS, type Basis, type RowKind } from '@/lib/analytics'
import { PERIODS, type Period } from '@/lib/period'

const BASIS_OPTIONS: { value: Basis; label: string }[] = [
  { value: 'servicio', label: 'Servicio' },
  { value: 'emision', label: 'Emisión' },
  { value: 'caja', label: 'Caja' },
]

/** Período, base y moneda de un reporte, siempre en la URL: se comparten, se recargan y se exportan iguales. */
export function ReportFilters({
  period,
  basis,
  kind,
  currency,
  currencies,
}: {
  period: Period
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
      <NativeSelect
        aria-label="Período"
        value={period.key}
        onChange={(e) => {
          const key = e.target.value
          update(
            key === 'rango'
              ? { periodo: key, desde: period.from ?? params.get('desde'), hasta: period.to ?? params.get('hasta') }
              : { periodo: key, desde: null, hasta: null },
          )
        }}
        className="w-auto min-w-[150px]"
      >
        {PERIODS.map(([key, label]) => (
          <option key={key} value={key}>
            {label}
          </option>
        ))}
      </NativeSelect>
      {period.key === 'rango' && (
        <fieldset className="flex items-center gap-1.5">
          <legend className="sr-only">Fechas del reporte</legend>
          <Input
            type="date"
            aria-label="Desde"
            value={period.from ?? ''}
            max={period.to ?? undefined}
            onChange={(e) => e.target.value && update({ desde: e.target.value })}
            className="num w-[150px]"
          />
          <span aria-hidden className="text-xs text-subtle">
            –
          </span>
          <Input
            type="date"
            aria-label="Hasta"
            value={period.to ?? ''}
            min={period.from ?? undefined}
            onChange={(e) => e.target.value && update({ hasta: e.target.value })}
            className="num w-[150px]"
          />
        </fieldset>
      )}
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
      {pending && <LoaderCircle className="size-4 animate-spin text-subtle" aria-label="Actualizando" />}
    </div>
  )
}
