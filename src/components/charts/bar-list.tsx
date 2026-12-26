'use client'

import Link from 'next/link'
import * as React from 'react'
import { Badge } from '@/components/ui/badge'
import { Tooltip } from '@/components/ui/tooltip'
import { formatMoney } from '@/lib/format'
import { cn } from '@/lib/utils'

export type BarPart = { label: string; amount: string; fill: string }
export type BarRow = {
  key: string
  label: string
  href?: string
  tag?: string
  /** Debajo del nombre. */
  note?: string
  /** Cifra que encabeza la fila. */
  value: string
  /** Partes de la barra, en el orden de la leyenda. */
  parts: BarPart[]
}

const width = (amount: string, max: number) => `${max > 0 ? (Math.max(0, Number(amount)) / max) * 100 : 0}%`

/**
 * Barras horizontales con una sola escala. `stacked`: las partes suman la cifra de la fila. `grouped`: una barra por
 * medida, cada una con su importe. Con dos o más medidas hay leyenda; el detalle sale al señalar la fila o enfocarla.
 */
export function BarList({
  rows,
  currency,
  mode = 'stacked',
  limit = 8,
  noun = 'filas',
}: {
  rows: BarRow[]
  currency: string
  mode?: 'stacked' | 'grouped'
  /** Las demás, tras «Ver todos». */
  limit?: number
  noun?: string
}) {
  const [all, setAll] = React.useState(false)
  const max = Math.max(
    0,
    ...rows.map((r) =>
      mode === 'grouped'
        ? Math.max(...r.parts.map((p) => Number(p.amount)))
        : r.parts.reduce((n, p) => n + Math.max(0, Number(p.amount)), 0),
    ),
  )
  const legend = [...new Map(rows.flatMap((r) => r.parts).map((p) => [p.label, p.fill]))]
  const money = (v: string) => formatMoney(v, currency)
  return (
    <div className="flex flex-1 flex-col px-2.5 pb-3">
      {legend.length > 1 && (
        <ul className="flex flex-wrap gap-x-4 gap-y-1 px-2.5 pb-2 text-xs text-muted">
          {legend.map(([label, fill]) => (
            <li key={label} className="flex items-center gap-1.5">
              <span aria-hidden className="size-2.5 rounded-[3px]" style={{ background: fill }} />
              {label}
            </li>
          ))}
        </ul>
      )}
      <ul className="rows-in">
        {(all ? rows : rows.slice(0, limit)).map((r, i) => {
          const parts = r.parts.filter((p) => mode === 'grouped' || Number(p.amount) > 0)
          const body = (
            <>
              <span className="flex min-w-0 flex-wrap items-baseline gap-x-2 [&>*]:max-w-full">
                <span className="truncate text-fg">{r.label}</span>
                {r.tag && <Badge className="self-center">{r.tag}</Badge>}
                {r.note && <span className="num truncate text-[11px] text-muted">{r.note}</span>}
              </span>
              <span className="num text-right font-medium text-fg">{r.value}</span>
              {mode === 'stacked' ? (
                <span aria-hidden className="col-span-2 mt-1.5 h-2.5">
                  <span
                    className="grow-x flex h-full gap-[2px]"
                    style={{ width: '100%', ['--i' as string]: Math.min(i, limit) }}
                  >
                    {parts.map((p, n) => (
                      <span
                        key={p.label}
                        className={cn(
                          'h-full min-w-[3px] transition-[width] duration-500',
                          n === parts.length - 1 && 'rounded-r-[4px]',
                        )}
                        style={{ width: width(p.amount, max), background: p.fill }}
                      />
                    ))}
                  </span>
                </span>
              ) : (
                <span className="col-span-2 mt-1.5 space-y-1">
                  {parts.map((p, n) => (
                    <span key={p.label} className="flex items-center gap-2">
                      <span className="sr-only">{p.label}</span>
                      <span
                        aria-hidden
                        className={cn(
                          'grow-x h-2.5 rounded-r-[4px] transition-[width] duration-500',
                          Number(p.amount) > 0 && 'min-w-[2px]',
                        )}
                        style={{
                          width: `calc((100% - 84px) * ${parseFloat(width(p.amount, max)) / 100})`,
                          background: p.fill,
                          ['--i' as string]: i * 2 + n,
                        }}
                      />
                      <span className="num text-[11px] text-muted">{money(p.amount)}</span>
                    </span>
                  ))}
                </span>
              )}
            </>
          )
          const cls =
            'grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-3 rounded-lg px-2.5 py-2 text-[13px] transition-colors hover:bg-surface-2/70 focus-visible:bg-surface-2/70'
          const line = r.href ? (
            <Link href={r.href} className={cls}>
              {body}
            </Link>
          ) : (
            <div className={cls}>{body}</div>
          )
          return (
            <li key={r.key}>
              {mode === 'stacked' && legend.length > 1 ? (
                <Tooltip
                  side="top"
                  content={
                    <span className="grid gap-1">
                      {parts.map((p) => (
                        <span key={p.label} className="flex items-center gap-2">
                          <span aria-hidden className="size-2 rounded-[2px]" style={{ background: p.fill }} />
                          <span className="flex-1 text-muted">{p.label}</span>
                          <span className="num pl-3">{money(p.amount)}</span>
                        </span>
                      ))}
                    </span>
                  }
                >
                  {line}
                </Tooltip>
              ) : (
                line
              )}
            </li>
          )
        })}
      </ul>
      {rows.length > limit && (
        <button
          type="button"
          onClick={() => setAll((a) => !a)}
          aria-expanded={all}
          className="no-print mt-1 h-9 rounded-lg px-2.5 text-left text-[13px] font-medium text-muted transition-colors hover:bg-surface-2 hover:text-fg"
        >
          {all ? 'Ver menos' : `Ver todos: ${rows.length} ${noun}`}
        </button>
      )}
    </div>
  )
}
