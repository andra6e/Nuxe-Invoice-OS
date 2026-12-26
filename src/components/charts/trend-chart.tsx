'use client'

import { ChartLine, Table2 } from 'lucide-react'
import { animate, useReducedMotion } from 'motion/react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { monthLabel, niceRange } from '@/lib/chart'
import { formatMoney } from '@/lib/format'
import { DUR, EASE } from '@/lib/motion'
import { cn } from '@/lib/utils'
import type { SeriesPoint, TrendPoint } from '@/server/types'

const PAD = { top: 14, right: 14, bottom: 26, left: 52 }
type Key = 'income' | 'expense' | 'net'
type Point = SeriesPoint & Partial<TrendPoint>

/** Pasa de unos valores a otros al cambiar un filtro. Si cambia la cantidad de puntos, se muestran directamente. */
function useTween(values: number[]) {
  const reduced = useReducedMotion()
  const signature = values.join()
  const [shown, setShown] = React.useState(values)
  const from = React.useRef(values)
  React.useEffect(() => {
    const to = signature.split(',').map(Number)
    const start = from.current
    if (reduced || start.length !== to.length) {
      from.current = to
      setShown(to)
      return
    }
    const run = animate(0, 1, {
      duration: DUR.slow,
      ease: EASE.out,
      onUpdate: (t) => {
        from.current = to.map((v, i) => start[i]! + (v - start[i]!) * t)
        setShown(from.current)
      },
    })
    return () => run.stop()
  }, [signature, reduced])
  return shown.length === values.length ? shown : values
}

/**
 * Evolución mensual con un solo eje. Los importes llegan ya calculados como texto; aquí solo se convierten a número
 * para dibujar. Puntero y teclado (← →) muestran el mismo detalle, y hay tabla equivalente.
 */
export function TrendChart({
  points,
  currency,
  labels,
  height = 268,
  fill,
}: {
  points: Point[]
  currency: string
  labels: { income: string; expense: string; result: string }
  height?: number
  /** Crece hasta ocupar el alto del panel; `height` es el mínimo. */
  fill?: boolean
}) {
  const box = React.useRef<HTMLDivElement>(null)
  const [width, setWidth] = React.useState(720)
  const [H, setH] = React.useState(height)
  const [active, setActive] = React.useState<number | null>(null)
  const [table, setTable] = React.useState(false)
  const [visible, setVisible] = React.useState<Record<Key, boolean>>({ income: true, expense: true, net: false })
  const [compare, setCompare] = React.useState(false)
  const gradient = React.useId()

  React.useEffect(() => {
    const el = box.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => {
      setWidth(Math.max(260, Math.round(entry!.contentRect.width)))
      if (fill) setH(Math.max(height, Math.round(entry!.contentRect.height)))
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [table, fill, height])

  const all = [
    { key: 'income' as const, label: labels.income, color: 'var(--chart-in)' },
    { key: 'expense' as const, label: labels.expense, color: 'var(--chart-out)' },
    { key: 'net' as const, label: labels.result, color: 'var(--violet)' },
  ]
  const series = all.filter((s) => visible[s.key])
  const before = (p: Point, key: Key) =>
    key === 'income' ? p.prev_income : key === 'expense' ? p.prev_expense : undefined
  const comparable = points.some((p) => p.prev_income || p.prev_expense)
  const comparing = compare && comparable

  // Un solo arreglo con todo lo que se dibuja, para que las líneas y el eje cambien a la vez.
  const raw = all.flatMap((s) => points.map((p) => Number(p[s.key])))
  const used = [
    ...series.flatMap((s) => points.map((p) => Number(p[s.key]))),
    ...(comparing ? series.flatMap((s) => points.map((p) => Number(before(p, s.key) ?? 0))) : []),
  ]
  const ticks = niceRange(Math.min(0, ...used), Math.max(0, ...used))
  const smooth = useTween([...raw, ticks[0]!, ticks.at(-1) || 1])
  const max = smooth.at(-1)!
  const min = smooth.at(-2)!
  const value = (key: Key, i: number) => smooth[all.findIndex((s) => s.key === key) * points.length + i]!

  const inner = width - PAD.left - PAD.right
  const plotH = H - PAD.top - PAD.bottom
  const x = (i: number) => PAD.left + (points.length === 1 ? inner / 2 : (inner * i) / (points.length - 1))
  const y = (v: number) => PAD.top + plotH * (1 - (v - min) / (max - min || 1))
  const line = (at: (i: number) => number | null) => {
    let pen = false
    return points
      .map((_, i) => {
        const v = at(i)
        if (v === null) {
          pen = false
          return ''
        }
        const step = `${pen ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`
        pen = true
        return step
      })
      .join('')
  }
  const every = Math.max(1, Math.ceil(points.length / Math.max(2, Math.floor(inner / 46))))
  const last = points.length - 1
  const point = active === null ? null : points[active]
  const money = (v: string) => formatMoney(v, currency)

  const move = (e: React.PointerEvent<SVGSVGElement>) => {
    const px = e.clientX - e.currentTarget.getBoundingClientRect().left - PAD.left
    setActive(points.length === 1 ? 0 : Math.max(0, Math.min(last, Math.round((px / inner) * last))))
  }

  return (
    <div className={cn('px-5 pb-5', fill && 'flex flex-1 flex-col')}>
      <div className="mb-2 flex flex-wrap items-center gap-1.5 text-xs" role="group" aria-label="Series del gráfico">
        {all.map((s) => (
          <Chip
            key={s.key}
            on={visible[s.key]}
            // Siempre queda al menos una serie a la vista.
            onClick={() => (!visible[s.key] || series.length > 1) && setVisible((v) => ({ ...v, [s.key]: !v[s.key] }))}
          >
            <span
              aria-hidden
              className="h-0.5 w-3.5 rounded-full"
              style={{ background: visible[s.key] ? s.color : 'var(--border-strong)' }}
            />
            {s.label}
          </Chip>
        ))}
        {comparable && (
          <Chip on={compare} onClick={() => setCompare((c) => !c)}>
            <span aria-hidden className="w-3.5 border-t-2 border-dashed border-current" />
            Año anterior
          </Chip>
        )}
        <Button size="sm" variant="ghost" className="no-print ml-auto" onClick={() => setTable((t) => !t)}>
          {table ? <ChartLine aria-hidden /> : <Table2 aria-hidden />} {table ? 'Gráfico' : 'Tabla'}
        </Button>
      </div>

      {table ? (
        <div className="max-h-[320px] animate-[rise_var(--dur-slow)_var(--ease-out)] overflow-auto rounded-xl border border-border">
          <table className="w-full min-w-[460px] text-left text-[13px]">
            <caption className="sr-only">Evolución mensual en {currency}</caption>
            <thead className="sticky top-0 bg-surface text-xs text-subtle">
              <tr className="border-b border-border">
                <th scope="col" className="px-4 py-2 font-medium">
                  Mes
                </th>
                {all.map((s) => (
                  <th key={s.key} scope="col" className="px-4 py-2 text-right font-medium">
                    {s.label}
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
        <div ref={box} className={cn('relative', fill && 'flex-1')} style={{ minHeight: height }}>
          <svg
            width="100%"
            height={H}
            viewBox={`0 0 ${width} ${H}`}
            role="img"
            tabIndex={0}
            aria-label={`Evolución mensual en ${currency}: ${series.map((s) => s.label).join(' y ')}, de ${monthLabel(points[0]!.month)} a ${monthLabel(points[last]!.month)}. Usa las flechas para recorrer los meses.`}
            className="absolute inset-0 block touch-pan-y rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-accent"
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
                <stop offset="0%" stopColor="var(--chart-in)" stopOpacity="0.2" />
                <stop offset="100%" stopColor="var(--chart-in)" stopOpacity="0.01" />
              </linearGradient>
            </defs>
            {ticks.map((t) => (
              <g key={t}>
                <line
                  x1={PAD.left}
                  x2={width - PAD.right}
                  y1={y(t)}
                  y2={y(t)}
                  stroke={t === 0 && min < 0 ? 'var(--border-strong)' : 'var(--border)'}
                />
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
                  className={cn('text-[11px]', active === i ? 'fill-fg' : 'fill-subtle')}
                >
                  {monthLabel(p.month, false)}
                  {(p.month.endsWith('-01') || points.length === 1) && ` ${p.month.slice(2, 4)}`}
                </text>
              ) : null,
            )}
            {active !== null && (
              <line x1={x(active)} x2={x(active)} y1={PAD.top} y2={H - PAD.bottom} stroke="var(--border-strong)" />
            )}
            {/* Al cambiar el tramo de meses, las líneas se vuelven a descubrir. */}
            <g
              key={`${points[0]!.month}-${points.length}`}
              className="animate-[reveal_var(--dur-chart)_var(--ease-chart)]"
            >
              {points.length > 1 && visible.income && (
                <path
                  d={`${line((i) => value('income', i))}L${x(last)},${y(0)}L${x(0)},${y(0)}Z`}
                  fill={`url(#${gradient})`}
                />
              )}
              {comparing &&
                series.map((s) => (
                  <path
                    key={s.key}
                    d={line((i) => {
                      const v = before(points[i]!, s.key)
                      return v == null ? null : Number(v)
                    })}
                    fill="none"
                    stroke={s.color}
                    strokeOpacity="0.6"
                    strokeWidth="1.5"
                    strokeDasharray="4 4"
                  />
                ))}
              {series.map((s) => (
                <g key={s.key}>
                  <path
                    d={line((i) => value(s.key, i))}
                    fill="none"
                    stroke={s.color}
                    strokeWidth="2"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                  <circle
                    cx={x(active ?? last)}
                    cy={y(value(s.key, active ?? last))}
                    r="4.5"
                    fill={s.color}
                    stroke="var(--surface)"
                    strokeWidth="2"
                  />
                </g>
              ))}
            </g>
          </svg>
          {point && active !== null && (
            <div
              className="glass pointer-events-none absolute top-2 left-0 z-10 w-[224px] animate-[dlg-fade_120ms_ease-out] rounded-xl px-3 py-2.5 text-xs transition-transform duration-150 ease-out"
              style={{
                transform: `translateX(${Math.round(x(active) > width / 2 ? x(active) - 236 : x(active) + 12)}px)`,
              }}
            >
              <p className="mb-1.5 font-medium text-fg">{monthLabel(point.month)}</p>
              {all.map((s) => (
                <div key={s.key} className="py-0.5">
                  <p className="flex items-center gap-2">
                    <span aria-hidden className="h-0.5 w-3 rounded-full" style={{ background: s.color }} />
                    <span className="flex-1 text-muted">{s.label}</span>
                    <span className="num font-medium text-fg">{money(point[s.key])}</span>
                  </p>
                  {comparing && before(point, s.key) && (
                    <p className="num text-right text-muted">Año anterior: {money(before(point, s.key)!)}</p>
                  )}
                </div>
              ))}
              {Number(point.drafts ?? 0) > 0 && (
                <p className="num mt-1 border-t border-[var(--glass-edge)] pt-1.5 text-muted">
                  {money(point.drafts!)} en borrador
                </p>
              )}
              {point.missing > 0 && <p className="mt-0.5 text-expense">{point.missing} sin tasa</p>}
            </div>
          )}
          <p className="sr-only" aria-live="polite">
            {point && `${monthLabel(point.month)}: ${all.map((s) => `${s.label} ${money(point[s.key])}`).join(', ')}`}
          </p>
        </div>
      )}
    </div>
  )
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn(
        'flex h-7 items-center gap-2 rounded-lg border px-2.5 transition-[background-color,border-color,color,transform] active:scale-[0.97] pointer-coarse:h-9',
        on ? 'border-border-strong bg-surface-2 text-fg' : 'border-border text-muted hover:text-fg',
      )}
    >
      {children}
    </button>
  )
}
