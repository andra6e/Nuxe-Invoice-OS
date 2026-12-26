'use client'

import { LoaderCircle, Search, X } from 'lucide-react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import * as React from 'react'
import { Input, NativeSelect } from '@/components/ui/field'
import { CLIENT_TYPE_LABEL, CLIENT_TYPES } from '@/lib/catalog'

/** Búsqueda y filtros de la lista. Todo vive en la URL: se puede compartir, recargar y volver atrás. */
export function ClientFilters() {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const [pending, start] = React.useTransition()
  const [q, setQ] = React.useState(params.get('q') ?? '')

  const update = React.useCallback(
    (changes: Record<string, string | null>) => {
      const next = new URLSearchParams(params.toString())
      for (const [k, v] of Object.entries(changes)) {
        if (v) next.set(k, v)
        else next.delete(k)
      }
      next.delete('pagina') // cualquier filtro nuevo vuelve a la primera página
      const qs = next.toString()
      start(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }))
    },
    [params, pathname, router],
  )

  // Búsqueda con espera de 300 ms entre pulsaciones.
  React.useEffect(() => {
    if ((params.get('q') ?? '') === q.trim()) return
    const t = setTimeout(() => update({ q: q.trim() || null }), 300)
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
          placeholder="Buscar por nombre, correo o RTN"
          aria-label="Buscar clientes"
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
      <div className="grid w-full grid-cols-3 gap-2 sm:flex sm:w-auto">
        <NativeSelect
          aria-label="Tipo"
          value={params.get('tipo') ?? ''}
          onChange={(e) => update({ tipo: e.target.value || null })}
          className="min-w-0 sm:w-auto sm:min-w-[136px]"
        >
          <option value="">Tipo</option>
          {CLIENT_TYPES.map((t) => (
            <option key={t} value={t}>
              {CLIENT_TYPE_LABEL[t]}
            </option>
          ))}
        </NativeSelect>
        <NativeSelect
          aria-label="Estado"
          value={params.get('estado') ?? 'active'}
          onChange={(e) => update({ estado: e.target.value === 'active' ? null : e.target.value })}
          className="min-w-0 sm:w-auto sm:min-w-[124px]"
        >
          <option value="active">Activos</option>
          <option value="archived">Archivados</option>
          <option value="all">Todos</option>
        </NativeSelect>
        <NativeSelect
          aria-label="Orden"
          value={params.get('orden') ?? 'name'}
          onChange={(e) => update({ orden: e.target.value === 'name' ? null : e.target.value })}
          className="min-w-0 sm:w-auto sm:min-w-[140px]"
        >
          <option value="name">A–Z</option>
          <option value="recent">Recientes</option>
        </NativeSelect>
      </div>
    </div>
  )
}
