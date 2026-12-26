'use client'

import Link from 'next/link'
import * as React from 'react'
import { Donut, toSlices, useSlice } from '@/components/charts/donut'
import { EXPENSE_TOP, expenseHue, hue, TOP } from '@/components/charts/palette'
import { Badge } from '@/components/ui/badge'
import { formatMoney } from '@/lib/format'
import { cn } from '@/lib/utils'

export type ShareItem = {
  key: string
  label: string
  amount: string
  share: string | null
  href?: string
  tag?: string
  /** Segunda línea: número de facturas, saldo. */
  note?: string
}

/** Anillo con el total y, al lado, cada parte de mayor a menor. Señalar una parte la ilumina en los dos sitios. */
export function ShareChart({
  items,
  title,
  total,
  currency,
  palette = 'cat',
  others,
  wide,
}: {
  items: ShareItem[]
  /** Qué se reparte: «Gastos devengados». */
  title: string
  total: string
  currency: string
  /** `expense`: los colores de las categorías de gasto, los mismos del Resumen. */
  palette?: 'cat' | 'expense'
  others?: string
  /** El anillo al lado de la lista desde pantallas medianas. */
  wide?: boolean
}) {
  const state = useSlice()
  const expense = palette === 'expense'
  const color = expense ? expenseHue : hue
  const parts = items.filter((i) => Number(i.amount) > 0)
  const { slices, cut } = toSlices(parts, { color, top: expense ? EXPENSE_TOP : TOP, others })
  if (slices.length === 0) return null
  const rest = slices.length > cut ? slices.at(-1)! : null
  const rows: (ShareItem & { fill: string })[] = [
    ...parts.slice(0, cut).map((p, i) => ({ ...p, fill: color(i) })),
    ...(rest ? [{ ...rest, href: undefined }] : []),
  ]
  return (
    <div className={cn('flex flex-1 flex-col gap-x-6 pt-1', wide && 'md:flex-row md:items-center md:px-3')}>
      <div className={cn('flex w-full px-2', wide && 'md:w-[44%]')}>
        <Donut
          slices={slices}
          state={state}
          currency={currency}
          label={title}
          center={{ title: 'Total', amount: total, caption: title }}
        />
      </div>
      <ul className={cn('rows-in min-w-0 px-2.5 pb-3', wide && 'flex-1 md:py-3')}>
        {rows.map((r) => {
          const cls = cn(
            'grid grid-cols-[10px_minmax(0,1fr)_auto] items-center gap-x-3 rounded-lg px-2.5 py-1.5 text-[13px] transition-colors',
            state.active === r.key && 'bg-surface-2/70',
          )
          const light = {
            onPointerEnter: () => state.over(r.key),
            onPointerLeave: () => state.over(null),
            onFocus: () => state.over(r.key),
            onBlur: () => state.over(null),
          }
          const body = (
            <>
              <span aria-hidden className="size-2.5 rounded-full" style={{ background: r.fill }} />
              <span className="flex min-w-0 items-center gap-2">
                <span className="truncate text-fg">{r.label}</span>
                {r.tag && <Badge>{r.tag}</Badge>}
              </span>
              <span className="num font-medium text-fg">{formatMoney(r.amount, currency)}</span>
              <span className="num col-start-2 truncate text-[11px] text-muted">{r.note}</span>
              <span className="num text-right text-[11px] text-muted">{r.share === null ? '—' : `${r.share} %`}</span>
              <span aria-hidden className="col-span-2 col-start-2 mt-1 h-[3px] rounded-full bg-surface-3">
                <span
                  className="grow-x block h-full rounded-full transition-[width] duration-500"
                  style={{ width: `${Math.min(100, Number(r.share ?? 0))}%`, background: r.fill }}
                />
              </span>
            </>
          )
          return (
            <li key={r.key}>
              {r.href ? (
                <Link href={r.href} className={cls} {...light}>
                  {body}
                </Link>
              ) : (
                <div className={cls} {...light}>
                  {body}
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
