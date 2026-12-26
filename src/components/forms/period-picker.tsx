'use client'

import { CalendarDays, ChevronLeft, ChevronRight, ChevronsUpDown, LoaderCircle } from 'lucide-react'
import { Popover as P } from 'radix-ui'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/field'
import { capitalize, MONTH_NAMES, PERIODS, periodTitle, type Period } from '@/lib/period'
import { cn } from '@/lib/utils'

export type PeriodChange = { periodo: string; desde: string | null; hasta: string | null }

/** Período de una pantalla: preajustes, año y mes, año completo o fechas propias. Los años salen de los registros. */
export function PeriodPicker({
  period,
  years,
  pending,
  onChange,
}: {
  period: Period
  years: number[]
  pending?: boolean
  onChange: (change: PeriodChange) => void
}) {
  const [open, setOpen] = React.useState(false)
  const shown = Number((period.from ?? '').slice(0, 4)) || years.at(-1)!
  const [year, setYear] = React.useState(shown)
  const [from, setFrom] = React.useState(period.from ?? '')
  const [to, setTo] = React.useState(period.to ?? '')
  const pick = (periodo: string, range?: { desde: string; hasta: string }) => {
    onChange({ periodo, desde: range?.desde ?? null, hasta: range?.hasta ?? null })
    setOpen(false)
  }
  // El mes marcado es el que se ve, se haya elegido por nombre o como «Este mes».
  const single = period.from && period.to && period.from.slice(0, 7) === period.to.slice(0, 7) && period.key !== 'rango'
  const current = single ? period.from!.slice(0, 7) : null
  const last = years.at(-1)!

  return (
    <P.Root
      open={open}
      onOpenChange={(o) => {
        setOpen(o)
        if (o) {
          setYear(shown)
          setFrom(period.from ?? '')
          setTo(period.to ?? '')
        }
      }}
    >
      <P.Trigger
        className="flex h-9 items-center gap-2 rounded-[10px] border border-border bg-surface px-3 text-[13px] font-medium text-fg transition-colors hover:bg-surface-2 data-[state=open]:border-border-strong"
        aria-label={`Período: ${periodTitle(period)}`}
      >
        {pending ? (
          <LoaderCircle className="size-4 animate-spin text-muted" aria-hidden />
        ) : (
          <CalendarDays className="size-4 text-muted" aria-hidden />
        )}
        <span className="whitespace-nowrap">{periodTitle(period)}</span>
        <ChevronsUpDown className="size-3.5 text-subtle" aria-hidden />
      </P.Trigger>
      <P.Portal>
        <P.Content
          align="end"
          sideOffset={6}
          collisionPadding={12}
          aria-label="Elegir período"
          className="glass z-50 flex max-h-[min(80dvh,560px)] w-[min(94vw,480px)] flex-col overflow-y-auto rounded-[16px] p-2 text-[13px] text-fg data-[state=closed]:animate-[pop-out_100ms_var(--ease-in-out)_forwards] data-[state=open]:animate-[pop-in_160ms_var(--ease-out)] sm:flex-row"
        >
          <ul className="grid shrink-0 grid-cols-2 gap-0.5 sm:w-[164px] sm:grid-cols-1 sm:border-r sm:border-[var(--glass-edge)] sm:pr-2">
            {PERIODS.filter(([k]) => k !== 'rango').map(([key, label]) => (
              <li key={key}>
                <button
                  type="button"
                  aria-pressed={period.key === key}
                  onClick={() => pick(key)}
                  className={cn(
                    'flex h-8 w-full items-center rounded-lg px-2.5 text-left transition-colors hover:bg-[var(--glass-hover)] pointer-coarse:h-10',
                    period.key === key && 'bg-[var(--glass-hover)] font-medium text-accent',
                  )}
                >
                  {label}
                </button>
              </li>
            ))}
          </ul>
          <div className="min-w-0 flex-1 px-1 pt-3 sm:pt-0 sm:pl-3">
            <div className="flex items-center justify-between gap-2">
              <Button
                size="icon-sm"
                variant="ghost"
                aria-label="Año anterior"
                disabled={year <= years[0]!}
                onClick={() => setYear(year - 1)}
              >
                <ChevronLeft />
              </Button>
              <button
                type="button"
                aria-pressed={period.key === String(year)}
                onClick={() => pick(String(year))}
                className={cn(
                  'num h-8 rounded-lg px-3 font-medium transition-colors hover:bg-[var(--glass-hover)]',
                  period.key === String(year) && 'bg-[var(--glass-hover)] text-accent',
                )}
              >
                {year} · año completo
              </button>
              <Button
                size="icon-sm"
                variant="ghost"
                aria-label="Año siguiente"
                disabled={year >= last}
                onClick={() => setYear(year + 1)}
              >
                <ChevronRight />
              </Button>
            </div>
            <div key={year} className="mt-1 grid animate-[pop-in_160ms_var(--ease-out)] grid-cols-3 gap-1">
              {MONTH_NAMES.map((name, i) => {
                const key = `${year}-${String(i + 1).padStart(2, '0')}`
                return (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={current === key}
                    aria-label={`${capitalize(name)} ${year}`}
                    onClick={() => pick(key)}
                    className={cn(
                      'h-9 rounded-lg transition-[background-color,transform] hover:bg-[var(--glass-hover)] active:scale-95 pointer-coarse:h-11',
                      current === key && 'bg-accent font-medium text-accent-fg hover:bg-accent',
                    )}
                  >
                    {capitalize(name).slice(0, 3)}
                  </button>
                )
              })}
            </div>
            <form
              className="mt-3 border-t border-[var(--glass-edge)] pt-3 pb-1"
              onSubmit={(e) => {
                e.preventDefault()
                if (from && to && from <= to) pick('rango', { desde: from, hasta: to })
              }}
            >
              <fieldset className="grid grid-cols-2 gap-2">
                <legend className="mb-1.5 text-xs text-muted">Fechas propias</legend>
                <Input
                  type="date"
                  aria-label="Desde"
                  value={from}
                  onChange={(e) => setFrom(e.target.value)}
                  className="num"
                />
                <Input
                  type="date"
                  aria-label="Hasta"
                  value={to}
                  min={from || undefined}
                  onChange={(e) => setTo(e.target.value)}
                  className="num"
                />
              </fieldset>
              <Button type="submit" size="sm" className="mt-2 w-full" disabled={!from || !to || from > to}>
                Aplicar fechas
              </Button>
            </form>
          </div>
        </P.Content>
      </P.Portal>
    </P.Root>
  )
}
