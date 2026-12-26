'use client'

import { LoaderCircle, Search, X } from 'lucide-react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import * as React from 'react'
import { Input, NativeSelect } from '@/components/ui/field'

const STATUS_OPTIONS = [
  ['all', 'Todas'],
  ['pending', 'Por cobrar'],
  ['overdue', 'Vencidas'],
  ['paid', 'Pagadas'],
  ['draft', 'Borradores'],
  ['void', 'Anuladas'],
] as const

/** Búsqueda (y estado) en la URL, para compartir, recargar y volver atrás. */
export function ListFilters({
  placeholder,
  label,
  withStatus,
}: {
  placeholder: string
  label: string
  withStatus?: boolean
}) {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const [pending, start] = React.useTransition()
  const [q, setQ] = React.useState(params.get('q') ?? '')

  const update = React.useCallback(
    (key: string, value: string | null) => {
      const next = new URLSearchParams(params.toString())
      if (value) next.set(key, value)
      else next.delete(key)
      next.delete('pagina')
      const qs = next.toString()
      start(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }))
    },
    [params, pathname, router],
  )

  React.useEffect(() => {
    if ((params.get('q') ?? '') === q.trim()) return
    const t = setTimeout(() => update('q', q.trim() || null), 300)
    return () => clearTimeout(t)
  }, [q, params, update])

  return (
    <div className="flex flex-wrap items-center gap-2 px-5 pb-3" role="search">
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
      {withStatus && (
        <NativeSelect
          aria-label="Estado"
          value={params.get('estado') ?? 'all'}
          onChange={(e) => update('estado', e.target.value === 'all' ? null : e.target.value)}
          className="w-auto min-w-[150px]"
        >
          {STATUS_OPTIONS.map(([value, text]) => (
            <option key={value} value={value}>
              {text}
            </option>
          ))}
        </NativeSelect>
      )}
    </div>
  )
}
