'use client'

import { Table2 } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { monthLabel, niceTicks } from '@/lib/chart'
import { formatMoney } from '@/lib/format'
import type { SeriesPoint } from '@/server/types'

const PAD = { top: 14, right: 14, bottom: 26, left: 52 }

/**
 * Evolución mensual de dos series con un solo eje. Los importes llegan ya calculados como texto; aquí solo se
 * convierten a número para dibujar. Puntero y teclado (← →) muestran el mismo detalle, y hay tabla equivalente.
 */
export function TrendChart({
  points,
  currency,
  labels,
  height: H = 268,
}: {
  points: SeriesPoint[]
  currency: string
  labels: { income: string; expense: string; result: string }
  height?: number
}) {
  const box = React.useRef<HTMLDivElement>(null)
  const [width, setWidth] = React.useState(720)
  const [active, setActive] = React.useState<number | null>(null)
  const [table, setTable] = React.useState(false)
  const gradient = React.useId()

  React.useEffect(() => {
    const el = box.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(260, Math.round(entry!.contentRect.width))))
    observer.observe(el)
    return () => observer.disconnect()
  }, [table])

  const ticks = niceTicks(Math.max(0, ...points.flatMap((p) => [Number(p.income), Number(p.expense)])))
  const max = ticks.at(-1) || 1
  const inner = width - PAD.left - PAD.right
  const plotH = H - PAD.top - PAD.bottom
  const x = (i: number) => PAD.left + (points.length === 1 ? inner / 2 : (inner * i) / (points.length - 1))
  const y = (v: number | string) => PAD.top + plotH * (1 - Math.max(0, Number(v)) / max)
  const path = (key: 'income' | 'expense') =>
    points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p[key]).toFixed(1)}`).join('')
  const every = Math.max(1, Math.ceil(points.length / Math.max(2, Math.floor(inner / 46))))
  const last = points.length - 1
  const point = active === null ? null : points[active]
  const money = (v: string) => formatMoney(v, currency)

  const series = [
    { key: 'income' as const, label: labels.income, color: 'var(--chart-in)' },
    { key: 'expense' as const, label: labels.expense, color: 'var(--chart-out)' },
  ]

  const move = (e: React.PointerEvent<SVGSVGElement>) => {
    const px = e.clientX - e.currentTarget.getBoundingClientRect().left - PAD.left
    setActive(points.length === 1 ? 0 : Math.max(0, Math.min(last, Math.round((px / inner) * last))))
  }

  return (
    <div className="px-5 pb-5">
      <div className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
        {series.map((s) => (
          <span key={s.key} className="flex items-center gap-2">
            <span aria-hidden className="h-0.5 w-4 rounded-full" style={{ background: s.color }} />
            {s.label}
          </span>
        ))}
        <Button
          size="sm"
          variant="ghost"
          className="no-print ml-auto"
          aria-pressed={table}
          onClick={() => setTable((t) => !t)}
        >
          <Table2 aria-hidden /> {table ? 'Ver gráfico' : 'Ver tabla'}
        </Button>
      </div>

      {table ? (
        <div className="max-h-[320px] overflow-auto rounded-xl border border-border">
          <table className="w-full min-w-[460px] text-left text-[13px]">
            <caption className="sr-only">Evolución mensual en {currency}</caption>
            <thead className="sticky top-0 bg-surface text-xs text-subtle">
              <tr className="border-b border-border">
                <th scope="col" className="px-4 py-2 font-medium">
                  Mes
                </th>
                {[labels.income, labels.expense, labels.result].map((l) => (
                  <th key={l} scope="col" className="px-4 py-2 text-right font-medium">
                    {l}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {[...points].reverse().map((p) => (
                <tr key={p.month}>
                  <th scope="row" className="px-4 py-2 font-normal text-fg">
                    {monthLabel(p.month)}
                    {p.missing > 0 && <span className="text-expense"> · {p.missing} sin tasa</span>}
                  </th>
                  <td className="num px-4 py-2 text-right text-fg">{money(p.income)}</td>
                  <td className="num px-4 py-2 text-right text-fg">{money(p.expense)}</td>
                  <td className="num px-4 py-2 text-right font-medium text-fg">{money(p.net)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div ref={box} className="relative">
          <svg
            width="100%"
            height={H}
            viewBox={`0 0 ${width} ${H}`}
            role="img"
            tabIndex={0}
            aria-label={`Evolución mensual en ${currency}: ${labels.income} y ${labels.expense}, de ${monthLabel(points[0]!.month)} a ${monthLabel(points[last]!.month)}. Usa las flechas para recorrer los meses.`}
            className="block touch-pan-y rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-accent"
            onPointerMove={move}
            onPointerDown={move}
            onPointerLeave={() => setActive(null)}
            onFocus={() => setActive((a) => a ?? last)}
            onBlur={() => setActive(null)}
            onKeyDown={(e) => {
              const next = { ArrowLeft: -1, ArrowRight: 1, Home: -points.length, End: points.length }[e.key]
              if (next === undefined) return
              e.preventDefault()
              setActive((a) => Math.max(0, Math.min(last, (a ?? last) + next)))
            }}
          >
            <defs>
              <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--chart-in)" stopOpacity="0.16" />
                <stop offset="100%" stopColor="var(--chart-in)" stopOpacity="0.02" />
              </linearGradient>
            </defs>
            {ticks.map((t) => (
              <g key={t}>
                <line x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} stroke="var(--border)" />
                <text x={PAD.left - 10} y={y(t) + 4} textAnchor="end" className="num fill-subtle text-[11px]">
                  {formatMoney(t, currency, { compact: true })}
                </text>
              </g>
            ))}
            {points.map((p, i) =>
              (last - i) % every === 0 ? (
                <text
                  key={p.month}
                  x={x(i)}
                  y={H - 6}
                  textAnchor={i === last && points.length > 1 ? 'end' : 'middle'}
                  className="fill-subtle text-[11px]"
                >
                  {monthLabel(p.month, false)}
                  {(p.month.endsWith('-01') || points.length === 1) && ` ${p.month.slice(2, 4)}`}
                </text>
              ) : null,
            )}
            {points.length > 1 && (
              <path d={`${path('income')}L${x(last)},${y(0)}L${x(0)},${y(0)}Z`} fill={`url(#${gradient})`} />
            )}
            {active !== null && (
              <line x1={x(active)} x2={x(active)} y1={PAD.top} y2={y(0)} stroke="var(--border-strong)" />
            )}
            {series.map((s) => (
              <g key={s.key}>
                <path
                  d={path(s.key)}
                  fill="none"
                  stroke={s.color}
                  strokeWidth="2"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
                <circle
                  cx={x(active ?? last)}
                  cy={y(points[active ?? last]![s.key])}
                  r="4.5"
                  fill={s.color}
                  stroke="var(--surface)"
                  strokeWidth="2"
                />
              </g>
            ))}
          </svg>
          {point && active !== null && (
            <div
              className="pointer-events-none absolute top-2 z-10 w-[212px] rounded-xl border border-border-strong bg-surface-2 px-3 py-2.5 text-xs shadow-pop"
              style={x(active) > width / 2 ? { right: width - x(active) + 12 } : { left: x(active) + 12 }}
            >
              <p className="mb-1.5 font-medium text-fg">{monthLabel(point.month)}</p>
              {series.map((s) => (
                <p key={s.key} className="flex items-center gap-2 py-0.5">
                  <span aria-hidden className="h-0.5 w-3 rounded-full" style={{ background: s.color }} />
                  <span className="flex-1 text-muted">{s.label}</span>
                  <span className="num font-medium text-fg">{money(point[s.key])}</span>
                </p>
              ))}
              <p className="mt-1 flex justify-between border-t border-border pt-1.5">
                <span className="text-muted">{labels.result}</span>
                <span className="num font-medium text-fg">{money(point.net)}</span>
              </p>
              <p className="mt-0.5 text-subtle">
                {point.count} {point.count === 1 ? 'operación' : 'operaciones'}
                {point.missing > 0 && ` · ${point.missing} sin tasa`}
              </p>
            </div>
          )}
          <p className="sr-only" aria-live="polite">
            {point &&
              `${monthLabel(point.month)}: ${labels.income} ${money(point.income)}, ${labels.expense} ${money(point.expense)}, ${labels.result} ${money(point.net)}`}
          </p>
        </div>
      )}
    </div>
  )
}
