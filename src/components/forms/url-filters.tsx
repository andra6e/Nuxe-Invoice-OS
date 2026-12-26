'use client'

import { LoaderCircle, Search, X } from 'lucide-react'
import * as React from 'react'
import { PeriodPicker } from '@/components/forms/period-picker'
import { useUrlFilters } from '@/components/forms/use-url-filters'
import { Button } from '@/components/ui/button'
import { Input, NativeSelect } from '@/components/ui/field'
import type { Period } from '@/lib/period'
import { cn } from '@/lib/utils'

export type UrlSelect = {
  param: string
  label: string
  /** El primer valor es el de «sin filtro» y no se escribe en la URL. */
  options: readonly (readonly [string, string])[]
}

/** Búsqueda, estado, listas y período de una lista. */
export function UrlFilters({
  placeholder,
  label,
  chips,
  selects = [],
  dates,
  period,
}: {
  /** Sin él no hay cuadro de búsqueda. */
  placeholder?: string
  label: string
  /** Filtro principal, siempre a la vista (casi siempre el estado). */
  chips?: UrlSelect
  selects?: UrlSelect[]
  /** Etiqueta de dos fechas sueltas. Sin ella no se muestran. */
  dates?: string
  /** Selector de período con preajustes, meses y años. */
  period?: { value: Period; years: number[] }
}) {
  const { params, pending, update } = useUrlFilters()
  const [q, setQ] = React.useState(params.get('q') ?? '')

  React.useEffect(() => {
    if ((params.get('q') ?? '') === q.trim()) return
    const t = setTimeout(() => update({ q: q.trim() || null }), 300)
    return () => clearTimeout(t)
  }, [q, params, update])

  const from = params.get('desde') ?? ''
  const to = params.get('hasta') ?? ''

  return (
    <div className="flex flex-wrap items-center gap-2 px-5 py-3" role="search" aria-label={label} aria-busy={pending}>
      {placeholder && (
        <div className="relative min-w-[200px] flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle"
            aria-hidden
          />
          <Input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={placeholder}
            aria-label={label}
            className="pr-9 pl-9"
            maxLength={100}
          />
          {pending ? (
            <LoaderCircle
              className="absolute top-1/2 right-3 size-4 -translate-y-1/2 animate-spin text-subtle"
              aria-hidden
            />
          ) : (
            q && (
              <button
                type="button"
                onClick={() => setQ('')}
                aria-label="Borrar búsqueda"
                className="absolute top-1/2 right-2 grid size-6 -translate-y-1/2 place-items-center rounded-md text-subtle hover:text-fg"
              >
                <X className="size-3.5" />
              </button>
            )
          )}
        </div>
      )}
      {selects.map((s) => (
        <NativeSelect
          key={s.param}
          aria-label={s.label}
          value={params.get(s.param) ?? s.options[0]![0]}
          onChange={(e) => update({ [s.param]: e.target.value === s.options[0]![0] ? null : e.target.value })}
          className="w-auto max-w-[220px]"
        >
          {s.options.map(([value, text]) => (
            <option key={value} value={value}>
              {text}
            </option>
          ))}
        </NativeSelect>
      ))}
      {period && <PeriodPicker period={period.value} years={period.years} pending={pending} onChange={update} />}
      {dates && (
        <fieldset className="flex items-center gap-1.5">
          <legend className="sr-only">{dates}</legend>
          <Input
            type="date"
            aria-label={`${dates}: desde`}
            value={from}
            max={to || undefined}
            onChange={(e) => update({ desde: e.target.value || null })}
            className="num w-[150px]"
          />
          <span className="text-xs text-subtle" aria-hidden>
            –
          </span>
          <Input
            type="date"
            aria-label={`${dates}: hasta`}
            value={to}
            min={from || undefined}
            onChange={(e) => update({ hasta: e.target.value || null })}
            className="num w-[150px]"
          />
          {(from || to) && (
            <Button
              size="icon-sm"
              variant="ghost"
              aria-label="Quitar el período"
              onClick={() => update({ desde: null, hasta: null })}
            >
              <X />
            </Button>
          )}
        </fieldset>
      )}
      {chips && (
        <div className="-mx-5 basis-[calc(100%+2.5rem)] overflow-x-auto px-5 [scrollbar-width:none]">
          <ul className="flex min-w-max gap-1" aria-label={chips.label}>
            {chips.options.map(([value, text], i) => {
              const on = (params.get(chips.param) ?? chips.options[0]![0]) === value
              return (
                <li key={value}>
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => update({ [chips.param]: i === 0 ? null : value })}
                    className={cn(
                      'h-7 rounded-full border px-3 text-xs font-medium transition-[background-color,border-color,color,transform] active:scale-[0.97] pointer-coarse:h-9',
                      on
                        ? 'border-accent/30 bg-accent-soft text-accent'
                        : 'border-border text-muted hover:border-border-strong hover:text-fg',
                    )}
                  >
                    {text}
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </div>
  )
}
