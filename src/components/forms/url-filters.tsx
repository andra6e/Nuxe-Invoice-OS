'use client'

import { LoaderCircle, Search, X } from 'lucide-react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Input, NativeSelect } from '@/components/ui/field'

export type UrlSelect = {
  param: string
  label: string
  /** El primer valor es el de «sin filtro» y no se escribe en la URL. */
  options: readonly (readonly [string, string])[]
}

/** Filtros en la URL (búsqueda, listas y período) para compartir, recargar y volver atrás. */
export function UrlFilters({
  placeholder,
  label,
  selects = [],
  dates,
}: {
  /** Sin él no hay cuadro de búsqueda. */
  placeholder?: string
  label: string
  selects?: UrlSelect[]
  /** Etiqueta del período (por ejemplo «Fecha del cobro»). Sin ella no se muestran fechas. */
  dates?: string
}) {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const [pending, start] = React.useTransition()
  const [q, setQ] = React.useState(params.get('q') ?? '')

  const update = React.useCallback(
    (changes: Record<string, string | null>) => {
      const next = new URLSearchParams(params.toString())
      for (const [key, value] of Object.entries(changes)) {
        if (value) next.set(key, value)
        else next.delete(key)
      }
      next.delete('pagina')
      const qs = next.toString()
      start(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }))
    },
    [params, pathname, router],
  )

  React.useEffect(() => {
    if ((params.get('q') ?? '') === q.trim()) return
    const t = setTimeout(() => update({ q: q.trim() || null }), 300)
    return () => clearTimeout(t)
  }, [q, params, update])

  const from = params.get('desde') ?? ''
  const to = params.get('hasta') ?? ''

  return (
    <div className="flex flex-wrap items-center gap-2 px-5 pb-3" role="search" aria-label={label}>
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
          className="w-auto max-w-[240px] min-w-[150px]"
        >
          {s.options.map(([value, text]) => (
            <option key={value} value={value}>
              {text}
            </option>
          ))}
        </NativeSelect>
      ))}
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
    </div>
  )
}
