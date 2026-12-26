'use client'

import Link from 'next/link'
import * as React from 'react'
import { formatMoney } from '@/lib/format'
import { cn } from '@/lib/utils'

export type Slice = { key: string; label: string; amount: string; share: string | null; href?: string }

/** Un solo tono, de más a menos importe; «Otras» en neutro. La lista de al lado nombra cada parte. */
const FILL = [100, 78, 58, 42, 30]
const color = (i: number, slice: Slice) =>
  slice.key === 'otras'
    ? 'var(--border-strong)'
    : `color-mix(in oklab, var(--chart-out) ${FILL[i] ?? 30}%, var(--surface))`

export function ExpenseDonut({
  slices,
  total,
  currency,
  legend = true,
}: {
  slices: Slice[]
  total: string
  currency: string
  /** Sin lista cuando la tabla de al lado ya nombra cada parte: al pasar el cursor se nombra en el centro. */
  legend?: boolean
}) {
  const [active, setActive] = React.useState<string | null>(null)
  const r = 74
  const length = 2 * Math.PI * r
  const gap = slices.length > 1 ? 2.5 : 0
  const arcs = slices.map((s, i) => {
    const size = (Number(s.share ?? 0) / 100) * length
    const start = slices.slice(0, i).reduce((n, o) => n + (Number(o.share ?? 0) / 100) * length, 0)
    return { slice: s, size, start, fill: color(i, s) }
  })
  const shown = slices.find((s) => s.key === active)

  return (
    <div className="flex flex-1 flex-col gap-4 px-5 pb-5">
      <div className="relative mx-auto grid place-items-center">
        <svg viewBox="0 0 180 180" className="size-[180px] -rotate-90" aria-hidden>
          {arcs.map(({ slice, size, start, fill }) => (
            <circle
              key={slice.key}
              cx="90"
              cy="90"
              r={r}
              fill="none"
              stroke={fill}
              strokeWidth="22"
              strokeDasharray={`${Math.max(size - gap, 0.5)} ${length}`}
              strokeDashoffset={-start}
              className={cn('transition-opacity duration-150', active && active !== slice.key && 'opacity-40')}
              onPointerEnter={() => setActive(slice.key)}
              onPointerLeave={() => setActive(null)}
            />
          ))}
        </svg>
        <div className="pointer-events-none absolute w-[116px] text-center">
          <p className="num truncate text-[15px] font-semibold text-fg">
            {formatMoney(shown?.amount ?? total, currency)}
          </p>
          <p className="truncate text-xs text-muted">
            {shown ? (legend ? `${shown.share ?? 0} %` : `${shown.label} · ${shown.share ?? 0} %`) : 'Total'}
          </p>
        </div>
      </div>
      {legend && (
        <ul className="space-y-0.5 text-[13px]">
          {arcs.map(({ slice, fill }) => {
            const row = (
              <>
                <span aria-hidden className="size-2.5 shrink-0 rounded-[3px]" style={{ background: fill }} />
                <span className="min-w-0 flex-1 truncate text-fg">{slice.label}</span>
                <span className="num text-fg">{formatMoney(slice.amount, currency)}</span>
                <span className="num w-14 text-right text-xs text-muted">
                  {slice.share === null ? '—' : `${slice.share} %`}
                </span>
              </>
            )
            const cls = 'flex items-center gap-2.5 rounded-lg px-2 py-1.5'
            return (
              <li
                key={slice.key}
                onPointerEnter={() => setActive(slice.key)}
                onPointerLeave={() => setActive(null)}
                onFocus={() => setActive(slice.key)}
                onBlur={() => setActive(null)}
              >
                {slice.href ? (
                  <Link href={slice.href} className={cn(cls, 'transition-colors hover:bg-surface-2')}>
                    {row}
                  </Link>
                ) : (
                  <div className={cls}>{row}</div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
