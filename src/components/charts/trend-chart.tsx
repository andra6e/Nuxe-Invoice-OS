'use client'

import * as React from 'react'
import { ViewToggle } from '@/components/charts/view-toggle'
import { monthLabel, niceRange, smoothPath } from '@/lib/chart'
import { formatMoney } from '@/lib/format'
import { useTween } from '@/lib/use-tween'
import { useView } from '@/lib/use-view'
import { cn } from '@/lib/utils'
import type { SeriesPoint, TrendPoint } from '@/server/types'

const hues = { income: 'var(--line-in)', expense: 'var(--line-out)', net: 'var(--violet)' }
const PAD = { top: 14, right: 14, bottom: 28, left: 54 }
type Key = 'income' | 'expense' | 'net'
type Point = SeriesPoint & Partial<TrendPoint>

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
  view: viewId,
  toggle = true,
}: {
  points: Point[]
  currency: string
  labels: { income: string; expense: string; result: string }
  height?: number
  /** Crece hasta ocupar el alto del panel; `height` es el mínimo. */
  fill?: boolean
  /** Con qué nombre se recuerda si se ve como gráfico o como tabla. */
  view: string
  /** Con su propio botón de tabla; sin él, lo pone quien lo usa. */
  toggle?: boolean
}) {
  const box = React.useRef<HTMLDivElement>(null)
  const [width, setWidth] = React.useState(720)
  const [H, setH] = React.useState(height)
  const [active, setActive] = React.useState<number | null>(null)
  const [view, setView] = useView(viewId)
  const table = view === 'table'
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
    { key: 'income' as const, label: labels.income, color: hues.income },
    { key: 'expense' as const, label: labels.expense, color: hues.expense },
    { key: 'net' as const, label: labels.result, color: hues.net },
  ]
  const series = all.filter((s) => visible[s.key])
  const before = (p: Point, key: Key) =>
    key === 'income' ? p.prev_income : key === 'expense' ? p.prev_expense : undefined
  const comparable = points.some((p) => p.prev_income || p.prev_expense)
  const comparing = compare && comparable

  const span = `${points[0]!.month}/${points.at(-1)!.month}`

  // Un solo arreglo con todo lo que se dibuja, para que las líneas y el eje cambien a la vez.
  const raw = all.flatMap((s) => points.map((p) => Number(p[s.key])))
  const used = [
    ...series.flatMap((s) => points.map((p) => Number(p[s.key]))),
    ...(comparing ? series.flatMap((s) => points.map((p) => Number(before(p, s.key) ?? 0))) : []),
  ]
  const ticks = niceRange(Math.min(0, ...used), Math.max(0, ...used))
  const smooth = useTween([...raw, ticks[0]!, ticks.at(-1) || 1], span)
  const max = smooth.at(-1)!
  const min = smooth.at(-2)!
  const value = (key: Key, i: number) => smooth[all.findIndex((s) => s.key === key) * points.length + i]!

  const inner = width - PAD.left - PAD.right
  const plotH = H - PAD.top - PAD.bottom
  const x = (i: number) => PAD.left + (points.length === 1 ? inner / 2 : (inner * i) / (points.length - 1))
  const y = (v: number) => PAD.top + plotH * (1 - (v - min) / (max - min || 1))
  /** Curva por los meses con dato; un mes sin dato corta la línea. */
  const line = (at: (i: number) => number | null) => {
    const runs: [number, number][][] = [[]]
    points.forEach((_, i) => {
      const v = at(i)
      if (v === null) runs.push([])
      else runs.at(-1)!.push([x(i), y(v)])
    })
    return runs.map(smoothPath).join('')
  }
  const every = Math.max(1, Math.ceil(points.length / Math.max(2, Math.floor(inner / 52))))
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
              className="size-2.5 rounded-[3px]"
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
        {toggle && <ViewToggle view={view} onChange={setView} className="ml-auto" />}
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
            <tbody className="rows-in divide-y divide-border">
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
          <span
            aria-hidden
            className="plot-dots"
            style={{ left: PAD.left, right: PAD.right, top: PAD.top, bottom: PAD.bottom }}
          />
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
              {(['income', 'expense'] as const).map((key) => (
                <linearGradient key={key} id={`${gradient}-${key}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={hues[key]} stopOpacity={key === 'income' ? 0.24 : 0.2} />
                  <stop offset="70%" stopColor={hues[key]} stopOpacity="0.05" />
                  <stop offset="100%" stopColor={hues[key]} stopOpacity="0" />
                </linearGradient>
              ))}
              <linearGradient id={`${gradient}-cursor`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--text)" stopOpacity="0" />
                <stop offset="30%" stopColor="var(--text)" stopOpacity="0.5" />
                <stop offset="100%" stopColor="var(--text)" stopOpacity="0.05" />
              </linearGradient>
            </defs>
            {ticks.map((t) => (
              <g key={t}>
                <line
                  x1={PAD.left}
                  x2={width - PAD.right}
                  y1={y(t)}
                  y2={y(t)}
                  stroke={t === 0 ? 'var(--border-strong)' : 'var(--border)'}
                  strokeOpacity={t === 0 ? 1 : 0.75}
                />
                <text x={PAD.left - 10} y={y(t) + 4} textAnchor="end" className="num fill-subtle text-xs">
                  {formatMoney(t, currency, { compact: true })}
                </text>
              </g>
            ))}
            {points.map((p, i) =>
              (last - i) % every === 0 ? (
                <text
                  key={p.month}
                  x={x(i)}
                  y={H - 7}
                  textAnchor={i === last && points.length > 1 ? 'end' : 'middle'}
                  className={cn('text-xs', active === i ? 'fill-fg' : 'fill-subtle')}
                >
                  {monthLabel(p.month, false)}
                  {(p.month.endsWith('-01') || points.length === 1) && ` ${p.month.slice(2, 4)}`}
                </text>
              ) : null,
            )}
            <rect
              x="-0.5"
              width="1"
              y={PAD.top}
              height={plotH}
              fill={`url(#${gradient}-cursor)`}
              className="transition-[transform,opacity] duration-150 ease-out"
              style={{ transform: `translateX(${x(active ?? last)}px)`, opacity: active === null ? 0 : 1 }}
            />
            {/* Al cambiar el tramo de meses, el gráfico se vuelve a dibujar: primero las líneas, después el área. */}
            <g key={span}>
              {points.length > 1 &&
                (['income', 'expense'] as const)
                  .filter((key) => visible[key])
                  .map((key) => (
                    <path
                      key={key}
                      d={`${line((i) => value(key, i))}L${x(last)},${y(0)}L${x(0)},${y(0)}Z`}
                      fill={`url(#${gradient}-${key})`}
                      className="animate-[fade_900ms_ease-out_520ms_backwards]"
                    />
                  ))}
              <g className="animate-[reveal_1.1s_var(--ease-chart)_120ms_backwards]">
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
                      className="animate-[fade_var(--dur-slow)_linear]"
                    />
                  ))}
                {series.map((s) => (
                  <path
                    key={s.key}
                    d={line((i) => value(s.key, i))}
                    fill="none"
                    stroke={s.color}
                    strokeWidth="2"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    className="animate-[fade_var(--dur-slow)_linear]"
                    style={{ filter: `drop-shadow(0 3px 7px color-mix(in oklab, ${s.color} 45%, transparent))` }}
                  />
                ))}
              </g>
              {series.map((s) => (
                <g key={s.key}>
                  {/* Un punto por mes mientras haya sitio; aparecen cuando la línea ya pasó por ahí. */}
                  {every === 1 &&
                    points.length > 1 &&
                    points.map((p, i) => (
                      <circle
                        key={p.month}
                        cx={x(i)}
                        cy={y(value(s.key, i))}
                        r="2.25"
                        fill={s.color}
                        className="animate-[fade_260ms_linear_backwards]"
                        style={{ animationDelay: `${280 + (i / last) * 620}ms` }}
                      />
                    ))}
                  <circle
                    r={active === null ? 4.5 : 5.5}
                    fill={s.color}
                    stroke={active === null ? 'var(--surface)' : 'var(--text)'}
                    strokeWidth="2"
                    className="animate-[fade_300ms_linear_900ms_backwards] transition-transform duration-150 ease-out"
                    style={{ transform: `translate(${x(active ?? last)}px, ${y(value(s.key, active ?? last))}px)` }}
                  />
                </g>
              ))}
            </g>
          </svg>
          {visible.income && active === null && (
            <span aria-hidden className="animate-[fade_600ms_linear_1s_backwards]">
              <span
                className="breath size-9 bg-[var(--line-in)]"
                style={{ left: x(last) - 18, top: y(value('income', last)) - 18 }}
              />
            </span>
          )}
          {point && active !== null && (
            <div
              className="tip pointer-events-none absolute top-1 left-0 z-10 w-[248px] animate-[dlg-fade_120ms_ease-out] rounded-[14px] px-3.5 py-3 text-xs transition-transform duration-150 ease-out"
              style={{
                transform: `translateX(${Math.round(Math.max(0, Math.min(width - 248, x(active) > width / 2 ? x(active) - 264 : x(active) + 16)))}px)`,
              }}
            >
              <p className="flex items-baseline justify-between gap-3 text-muted">
                <span className="capitalize">{monthLabel(point.month)}</span>
                <span className="truncate">{labels.result}</span>
              </p>
              <p className="num mt-0.5 mb-2 text-[21px] leading-7 font-medium tracking-[-0.02em] text-fg">
                {money(point.net)}
              </p>
              {all.slice(0, 2).map((s) => (
                <div key={s.key} className="py-[3px]">
                  <p className="flex items-center gap-2">
                    <span aria-hidden className="size-2.5 rounded-[3px]" style={{ background: s.color }} />
                    <span className="flex-1 truncate text-fg">{s.label}</span>
                    <span className="num rounded-full border border-[var(--edge-hi)] bg-surface-3 px-2 py-px font-medium text-fg">
                      {money(point[s.key])}
                    </span>
                  </p>
                  {comparing && before(point, s.key) && (
                    <p className="num mt-0.5 text-right text-muted">Año anterior: {money(before(point, s.key)!)}</p>
                  )}
                </div>
              ))}
              {Number(point.drafts ?? 0) > 0 && (
                <p className="num mt-1 border-t border-[var(--edge-hi)] pt-1.5 text-muted">
                  {money(point.drafts!)} sin enviar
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
