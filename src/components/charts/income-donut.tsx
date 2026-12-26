'use client'

import Link from 'next/link'
import * as React from 'react'
import { formatMoney } from '@/lib/format'
import { donutArcs, spreadLabels } from '@/lib/donut'
import { cn } from '@/lib/utils'

export type IncomeSlice = { key: string; label: string; amount: string; share: string | null; href?: string }

const W = 456
const H = 288
const C = { x: W / 2, y: H / 2 }
const R = 86
const BAND = 13
const fill = (i: number, key: string) => (key === 'otros' ? 'var(--border-strong)' : `var(--cat-${(i % 7) + 1})`)
const short = (s: string) => (s.length > 16 ? `${s.slice(0, 15).trimEnd()}…` : s)

/** Anillo fino con un color por cliente, su nombre alrededor y el total en el centro. */
export function IncomeDonut({ slices, total, currency }: { slices: IncomeSlice[]; total: string; currency: string }) {
  const [active, setActive] = React.useState<string | null>(null)
  const arcs = donutArcs(slices.map((s) => Number(s.amount)))
  const at = (angle: number, r: number) => ({ x: C.x + r * Math.sin(angle), y: C.y - r * Math.cos(angle) })

  // Cada nombre va al lado de su parte; los que quedarían encimados se separan en vertical.
  const labels = arcs.map((a, i) => ({ i, right: Math.sin(a.mid) >= 0, y: at(a.mid, R + 26).y }))
  const placed = new Map<number, number>()
  for (const side of [true, false]) {
    const group = labels.filter((l) => l.right === side)
    spreadLabels(
      group.map((l) => l.y),
      34,
      18,
      H - 18,
    ).forEach((y, n) => placed.set(group[n]!.i, y))
  }

  const length = 2 * Math.PI * R
  const gap = slices.length > 1 ? 3 : 0
  const shown = slices.find((s) => s.key === active)

  return (
    <div className="flex flex-1 flex-col items-center justify-center overflow-hidden px-3 pb-5">
      {/* En el teléfono los nombres no caben alrededor: el anillo crece y los nombres van en una lista debajo. */}
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full max-w-[500px] shrink-0 max-sm:-my-8 max-sm:w-[140%] max-sm:max-w-none"
        role="group"
        aria-label="Generado por cliente"
      >
        {arcs.map((a, i) => {
          const s = slices[i]!
          const size = (a.end - a.start) * R
          return (
            <circle
              key={s.key}
              aria-hidden
              cx={C.x}
              cy={C.y}
              r={R}
              fill="none"
              stroke={fill(i, s.key)}
              strokeWidth={active === s.key ? BAND + 4 : BAND}
              strokeDasharray={`${Math.max(size - gap, 1)} ${length}`}
              strokeDashoffset={-(a.start * R + gap / 2)}
              transform={`rotate(-90 ${C.x} ${C.y})`}
              className={cn(
                'transition-[opacity,stroke-width] duration-150',
                active && active !== s.key && 'opacity-35',
              )}
              onPointerEnter={() => setActive(s.key)}
              onPointerLeave={() => setActive(null)}
            />
          )
        })}
        <g aria-hidden className="pointer-events-none" textAnchor="middle">
          <text x={C.x} y={C.y + 3} className="num fill-fg text-[25px] font-semibold tracking-[-0.02em]">
            {formatMoney(shown?.amount ?? total, currency)}
          </text>
          <text x={C.x} y={C.y + 23} className="fill-muted text-[12px]">
            {shown ? `${short(shown.label)} · ${shown.share ?? 0} %` : 'Total'}
          </text>
        </g>
        <g className="max-sm:hidden">
          {arcs.map((a, i) => {
            const s = slices[i]!
            const side = Math.sin(a.mid) >= 0 ? 1 : -1
            const y = placed.get(i)!
            const from = at(a.mid, R + BAND / 2 + 3)
            const x = C.x + side * (R + 30)
            const label = (
              <>
                <title>{s.label}</title>
                <path
                  d={`M${from.x} ${from.y} L${x - side * 6} ${y} H${x}`}
                  fill="none"
                  stroke="var(--border-strong)"
                  strokeWidth="1"
                />
                <text
                  x={x + side * 5}
                  y={y - 1}
                  textAnchor={side > 0 ? 'start' : 'end'}
                  className="fill-fg text-[12px]"
                >
                  {short(s.label)}
                </text>
                <text
                  x={x + side * 5}
                  y={y + 13}
                  textAnchor={side > 0 ? 'start' : 'end'}
                  className="num fill-muted text-[11px]"
                >
                  {formatMoney(s.amount, currency)}
                </text>
              </>
            )
            const events = {
              onPointerEnter: () => setActive(s.key),
              onPointerLeave: () => setActive(null),
              className: cn('transition-opacity duration-150', active && active !== s.key && 'opacity-45'),
            }
            return s.href ? (
              <Link
                key={s.key}
                href={s.href}
                onFocus={() => setActive(s.key)}
                onBlur={() => setActive(null)}
                {...events}
              >
                {label}
              </Link>
            ) : (
              <g key={s.key} {...events}>
                {label}
              </g>
            )
          })}
        </g>
      </svg>
      <ul className="w-full space-y-0.5 text-[13px] sm:hidden">
        {slices.map((s, i) => {
          const row = (
            <>
              <span aria-hidden className="size-2.5 shrink-0 rounded-[3px]" style={{ background: fill(i, s.key) }} />
              <span className="min-w-0 flex-1 truncate text-fg">{s.label}</span>
              <span className="num text-fg">{formatMoney(s.amount, currency)}</span>
            </>
          )
          const cls = 'flex min-h-9 items-center gap-2.5 rounded-lg px-2'
          return (
            <li key={s.key}>
              {s.href ? (
                <Link href={s.href} className={cls}>
                  {row}
                </Link>
              ) : (
                <div className={cls}>{row}</div>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
