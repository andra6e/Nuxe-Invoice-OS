'use client'

import { ChevronsUpDown, Layers } from 'lucide-react'
import { useOptimistic, useTransition } from 'react'
import {
  Dropdown,
  DropdownContent,
  DropdownLabel,
  DropdownRadioGroup,
  DropdownRadioItem,
  DropdownSeparator,
  DropdownTrigger,
} from '@/components/ui/dropdown'
import { cn } from '@/lib/utils'
import { setScope } from '@/server/actions/context'

export type ScopeOption = { id: string; name: string; accent: string; active: boolean }

/** Selector de negocio: uno concreto o la vista consolidada de todos los que el usuario puede ver. */
export function ScopeSwitcher({ businesses, scopeId }: { businesses: ScopeOption[]; scopeId: string | null }) {
  const [pending, start] = useTransition()
  const [optimistic, setOptimistic] = useOptimistic(scopeId ?? 'all')
  if (businesses.length === 0) return null
  const current = businesses.find((b) => b.id === optimistic)
  const consolidated = businesses.length > 1

  return (
    <Dropdown>
      <DropdownTrigger
        className={cn(
          'flex h-9 max-w-[220px] items-center gap-2 rounded-[10px] border border-border bg-surface px-3 text-[13px] font-medium text-fg transition-colors hover:bg-surface-2',
          pending && 'opacity-70',
        )}
        aria-label={`Elegir negocio: ${current?.name ?? (consolidated ? 'Todos los negocios' : businesses[0]!.name)}`}
      >
        {current ? (
          <span aria-hidden className="size-2.5 shrink-0 rounded-full" style={{ background: current.accent }} />
        ) : (
          <Layers className="size-4 shrink-0 text-muted" aria-hidden />
        )}
        <span className="truncate">{current?.name ?? (consolidated ? 'Todos los negocios' : businesses[0]!.name)}</span>
        <ChevronsUpDown className="size-3.5 shrink-0 text-subtle" aria-hidden />
      </DropdownTrigger>
      <DropdownContent align="start" className="w-64">
        <DropdownLabel>Ver datos de</DropdownLabel>
        <DropdownRadioGroup
          value={optimistic}
          onValueChange={(v) =>
            start(async () => {
              setOptimistic(v)
              await setScope(v)
            })
          }
        >
          {consolidated && (
            <>
              <DropdownRadioItem value="all">
                <Layers className="size-4 text-muted" /> Todos los negocios
              </DropdownRadioItem>
              <DropdownSeparator />
            </>
          )}
          {businesses.map((b) => (
            <DropdownRadioItem key={b.id} value={b.id}>
              <span aria-hidden className="size-2.5 rounded-full" style={{ background: b.accent }} />
              <span className="truncate">{b.name}</span>
              {!b.active && <span className="ml-auto text-[11px] text-subtle">inactivo</span>}
            </DropdownRadioItem>
          ))}
        </DropdownRadioGroup>
      </DropdownContent>
    </Dropdown>
  )
}
