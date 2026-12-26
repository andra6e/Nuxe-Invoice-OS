'use client'

import * as React from 'react'
import { donutArcs } from '@/lib/donut'
import { formatMoney } from '@/lib/format'
import { hue, TOP } from './palette'

export type Slice = { key: string; label: string; amount: string; share: string | null; fill: string }

const W = 380
const H = 280
const C = { x: W / 2, y: H / 2 }
const R = 106
const BAND = 22

/**
 * Anillo de partes. Es decorativo para lectores de pantalla: la lista de al lado nombra cada parte con su importe. Las
 * partes conservan su clave, así al cambiar un filtro cada una pasa de su tamaño anterior al nuevo.
 */
export function Donut({
  slices,
  lit,
  currency,
  onLight,
  children,
}: {
  slices: Slice[]
  /** Parte iluminada: su importe va en la etiqueta. */
  lit: Slice
  currency: string
  onLight: (key: string | null) => void
  /** Centro del anillo. */
  children: React.ReactNode
}) {
  const arcs = donutArcs(slices.map((s) => Number(s.amount)))
  const length = 2 * Math.PI * R
  const gap = slices.length > 1 ? 3 : 0
  const mask = React.useId()
  const at = arcs[slices.indexOf(lit)]?.mid ?? 0
  // La etiqueta se apoya en el borde del anillo, junto a su parte, sin salirse del panel.
  const pill = { x: C.x + (R + 24) * Math.sin(at), y: C.y - (R + 10) * Math.cos(at) }
  return (
    <div className="relative isolate mx-auto mb-3 w-full max-w-[400px]">
      <span
        aria-hidden
        className="breath inset-x-[12%] -z-10 aspect-square"
        style={{ backgroundColor: lit.fill, top: '-2%' }}
      />
      <svg viewBox={`0 0 ${W} ${H}`} className="block w-full overflow-visible" aria-hidden>
        <mask id={mask} maskUnits="userSpaceOnUse" x="-40" y="-40" width={W + 80} height={H + 80}>
          <circle
            cx={C.x}
            cy={C.y}
            r={R}
            fill="none"
            stroke="white"
            strokeWidth={BAND + 60}
            pathLength={1}
            strokeDasharray="1"
            transform={`rotate(-90 ${C.x} ${C.y})`}
            className="animate-[draw_1s_var(--ease-chart)_120ms_backwards]"
          />
        </mask>
        <circle cx={C.x} cy={C.y} r={R} fill="none" stroke="var(--meter-off)" strokeWidth={BAND} opacity="0.5" />
        <g mask={`url(#${mask})`}>
          {arcs.map((a, i) => {
            const s = slices[i]!
            const on = s === lit
            return (
              <circle
                key={s.key}
                cx={C.x}
                cy={C.y}
                r={R}
                fill="none"
                stroke={s.fill}
                strokeWidth={on ? BAND + 4 : BAND}
                strokeDasharray={`${Math.max((a.end - a.start) * R - gap, 1)} ${length}`}
                strokeDashoffset={-(a.start * R + gap / 2)}
                transform={`rotate(-90 ${C.x} ${C.y})`}
                className="animate-[fade_var(--dur-chart)_linear]"
                style={{
                  filter: on ? `drop-shadow(0 0 9px color-mix(in oklab, ${s.fill} 60%, transparent))` : undefined,
                  transition:
                    'stroke-dasharray var(--dur-chart) var(--ease-chart), stroke-dashoffset var(--dur-chart) var(--ease-chart), stroke-width var(--dur) var(--ease-out), stroke var(--dur-slow) linear, opacity var(--dur) linear',
                }}
                opacity={on ? 1 : 0.82}
                onPointerEnter={() => onLight(s.key)}
                onPointerDown={() => onLight(s.key)}
                onPointerLeave={(e) => e.pointerType === 'mouse' && onLight(null)}
              />
            )
          })}
        </g>
      </svg>
      <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
        <div>{children}</div>
      </div>
      <div
        aria-hidden
        className="glass num pointer-events-none absolute flex -translate-x-1/2 -translate-y-1/2 animate-[fade_var(--dur-slow)_linear_700ms_backwards] items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap text-fg transition-[left,top] duration-200 ease-out"
        style={{ left: `${(pill.x / W) * 100}%`, top: `${(pill.y / H) * 100}%` }}
      >
        <span className="size-2 rounded-full transition-colors" style={{ background: lit.fill }} />
        {formatMoney(lit.amount, currency)}
        <span className="text-muted">{lit.share ?? 0} %</span>
      </div>
    </div>
  )
}

/** Las partes mayores con su color y el resto junto: «Otros» nunca es una sola. */
export function toSlices(
  items: { key: string; label: string; amount: string; share: string | null }[],
  color: (i: number) => string = hue,
  others = 'Otros',
): { slices: Slice[]; cut: number } {
  const cut = items.length > TOP ? TOP - 1 : TOP
  const slices = items.slice(0, cut).map((s, i) => ({ ...s, fill: color(i) }))
  const rest = items.slice(cut)
  if (rest.length > 0) {
    const sum = (key: 'amount' | 'share', digits: number) =>
      rest.reduce((n, c) => n + Number(c[key] ?? 0), 0).toFixed(digits)
    slices.push({
      key: 'otros',
      label: `${others} ${rest.length}`,
      amount: sum('amount', 2),
      share: sum('share', 1),
      fill: color(TOP),
    })
  }
  return { slices, cut }
}
