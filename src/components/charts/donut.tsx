'use client'

import { ArrowUpRight } from 'lucide-react'
import Link from 'next/link'
import * as React from 'react'
import { donutArcs, ringPath } from '@/lib/donut'
import { formatMoney } from '@/lib/format'
import { useTween } from '@/lib/use-tween'
import { cn } from '@/lib/utils'
import { hue, TOP } from './palette'

export type Slice = {
  key: string
  label: string
  amount: string
  share: string | null
  fill: string
  /** Detalle de la parte. */
  href?: string
  /** Lo que reúne «Otros». */
  parts?: { label: string; amount: string }[]
}

/** Radios sobre un lienzo de 300 × 300 centrado en 0,0. */
const R1 = 131
const R0 = 103
const GAP = 4
const CORNER = 5
/** Lo que la etiqueta puede subir por encima del gráfico, en px: el alto del título del panel. */
const HEAD = 56
/** Renglones de «Otros»: los que caben sin tapar el centro. */
const LINES = 4

/**
 * Qué parte está señalada. El puntero la señala mientras está encima; tocarla, hacer clic o llegar con el teclado la
 * deja fija hasta que se toca otra cosa o se pulsa Escape.
 */
export function useSlice() {
  const [over, setOver] = React.useState<string | null>(null)
  const [pinned, setPinned] = React.useState<string | null>(null)
  return { active: over ?? pinned, over: setOver, pinned, pin: setPinned }
}
export type SliceState = ReturnType<typeof useSlice>

/**
 * Anillo de partes. En reposo el centro dice el total; al señalar una parte se engrosa, las demás se atenúan y su nombre,
 * importe y participación salen en la etiqueta y en el centro. Funciona igual con puntero, dedo y teclado (← →).
 */
export function Donut({
  slices,
  state,
  currency,
  label,
  center,
  className,
}: {
  slices: Slice[]
  state: SliceState
  currency: string
  /** Qué reparte el anillo, para lectores de pantalla. */
  label: string
  center: { title: string; amount: string; caption: React.ReactNode; href?: string }
  className?: string
}) {
  const id = React.useId()
  const root = React.useRef<HTMLDivElement>(null)
  const stage = React.useRef<HTMLDivElement>(null)
  const tip = React.useRef<HTMLDivElement>(null)
  const middle = React.useRef<HTMLDivElement>(null)
  const { active, over, pinned, pin } = state
  const at = slices.findIndex((s) => s.key === active)
  const lit = at < 0 ? null : slices[at]!
  const amounts = useTween(
    slices.map((s) => Number(s.amount)),
    slices.map((s) => s.key).join(),
  )
  const arcs = donutArcs(amounts)
  const mid = arcs[at]?.mid ?? 0
  const gap = slices.length > 1 ? GAP : 0

  // La etiqueta se apoya por fuera de su parte, no se sale del recuadro del gráfico y no tapa la cifra del centro.
  React.useLayoutEffect(() => {
    const [box, ring, el] = [root.current, stage.current, tip.current]
    if (!box || !ring || !el) return
    const place = () => {
      const r = (R1 - 6) * (ring.offsetWidth / 300)
      const x = ring.offsetLeft + ring.offsetWidth / 2 + r * Math.sin(mid)
      const y = ring.offsetTop + ring.offsetHeight / 2 - r * Math.cos(mid)
      const [w, h] = [el.offsetWidth, el.offsetHeight]
      const clamp = (v: number, max: number) => Math.max(4, Math.min(max - 4, v))
      const left = clamp(x + ((Math.sin(mid) - 1) * w) / 2, box.clientWidth - w)
      let top = clamp(y + ((-Math.cos(mid) - 1) * h) / 2, box.clientHeight - h)
      const text = middle.current
      if (text) {
        const x0 = ring.offsetLeft + (ring.offsetWidth - text.offsetWidth) / 2
        const y0 = ring.offsetTop + (ring.offsetHeight - text.offsetHeight) / 2
        const y1 = y0 + text.offsetHeight
        const over = left < x0 + text.offsetWidth && left + w > x0 && top < y1 && top + h > y0
        // Arriba o abajo de la cifra, según de qué lado quede la parte. Arriba puede subir sobre el título del panel.
        if (over) top = Math.cos(mid) > 0 ? Math.max(-HEAD, y0 - h - 6) : clamp(y1 + 6, box.clientHeight - h)
      }
      el.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`
    }
    place()
    const observer = new ResizeObserver(place)
    observer.observe(box)
    return () => observer.disconnect()
  }, [mid, active])

  // Tocar fuera suelta la parte fija.
  React.useEffect(() => {
    if (pinned === null) return
    const away = (e: PointerEvent) => !root.current?.contains(e.target as Node) && pin(null)
    document.addEventListener('pointerdown', away)
    return () => document.removeEventListener('pointerdown', away)
  }, [pinned, pin])

  const show = lit
    ? {
        title: lit.label,
        amount: lit.amount,
        caption: lit.share === null ? null : `${lit.share} % del total`,
        href: lit.href,
      }
    : center
  const text = formatMoney(show.amount, currency)

  return (
    <div
      ref={root}
      className={cn('relative isolate grid min-h-[300px] flex-1 place-items-center [container-type:size]', className)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && pin(null)}
    >
      <div ref={stage} className="@container relative aspect-square" style={{ width: 'min(94cqw, 97cqh, 460px)' }}>
        <svg
          viewBox="-150 -150 300 300"
          className="block size-full overflow-visible rounded-full outline-none focus-visible:ring-2 focus-visible:ring-accent"
          role="listbox"
          tabIndex={0}
          aria-label={`${label}. Usa las flechas para recorrer las partes.`}
          aria-activedescendant={at < 0 ? undefined : `${id}-${at}`}
          onFocus={(e) => at < 0 && e.currentTarget.matches(':focus-visible') && pin(slices[0]?.key ?? null)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') return pin(null)
            const last = slices.length - 1
            const next = {
              ArrowRight: at >= last ? 0 : at + 1,
              ArrowDown: at >= last ? 0 : at + 1,
              ArrowLeft: at <= 0 ? last : at - 1,
              ArrowUp: at <= 0 ? last : at - 1,
              Home: 0,
              End: last,
            }[e.key]
            if (next === undefined) return
            e.preventDefault()
            pin(slices[next]!.key)
          }}
        >
          <defs>
            <radialGradient id={`${id}-plate`} cx="50%" cy="38%" r="65%">
              <stop offset="0%" stopColor="var(--plate-hi)" />
              <stop offset="100%" stopColor="var(--plate-lo)" />
            </radialGradient>
            <linearGradient id={`${id}-gloss`} gradientUnits="userSpaceOnUse" x1="-90" y1="-120" x2="90" y2="120">
              <stop offset="0%" stopColor="#fff" stopOpacity="0.2" />
              <stop offset="55%" stopColor="#fff" stopOpacity="0" />
              <stop offset="100%" stopColor="#000" stopOpacity="0.2" />
            </linearGradient>
            <pattern
              id={`${id}-hatch`}
              width="3.2"
              height="3.2"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(38)"
            >
              <rect width="1" height="3.2" fill="#fff" opacity="0.1" />
            </pattern>
            <mask id={`${id}-draw`} maskUnits="userSpaceOnUse" x="-190" y="-190" width="380" height="380">
              <circle
                r={(R0 + R1) / 2}
                fill="none"
                stroke="white"
                strokeWidth="110"
                pathLength={1}
                strokeDasharray="1"
                transform="rotate(-90)"
                className="animate-[draw_1s_var(--ease-chart)_120ms_backwards]"
              />
            </mask>
          </defs>
          <g aria-hidden pointerEvents="none">
            {/* Pista hundida alrededor y plato elevado en el centro. */}
            <circle r="140" fill="var(--groove)" stroke="var(--edge-lo)" />
            <circle r="140.5" fill="none" stroke="var(--edge-hi)" strokeWidth="0.75" opacity="0.7" />
            <circle
              r="95"
              fill={`url(#${id}-plate)`}
              stroke="var(--edge-hi)"
              strokeWidth="0.75"
              style={{ filter: 'drop-shadow(0 6px 14px var(--plate-shadow))' }}
            />
          </g>
          <g mask={`url(#${id}-draw)`}>
            {arcs.map((a, i) => {
              const s = slices[i]!
              const on = i === at
              const d = ringPath(R0, R1, a.start, a.end, gap, CORNER)
              return (
                <g
                  key={s.key}
                  id={`${id}-${i}`}
                  role="option"
                  aria-selected={on}
                  aria-label={`${s.label}: ${formatMoney(s.amount, currency)}${s.share === null ? '' : `, ${s.share} % del total`}`}
                  className="cursor-pointer"
                  onPointerEnter={(e) => e.pointerType === 'mouse' && over(s.key)}
                  onPointerLeave={(e) => e.pointerType === 'mouse' && over(null)}
                  onClick={() => pin(pinned === s.key ? null : s.key)}
                  style={{
                    opacity: lit && !on ? 0.42 : 1,
                    transform: on ? 'scale(1.022)' : undefined,
                    filter: on ? `drop-shadow(0 0 10px color-mix(in oklab, ${s.fill} 62%, transparent))` : undefined,
                    transition:
                      'opacity var(--dur) var(--ease-out), transform var(--dur) var(--ease-out), filter var(--dur) linear',
                  }}
                >
                  <path
                    d={d}
                    style={{
                      fill: s.fill,
                      stroke: s.fill,
                      strokeWidth: on ? 3.5 : 0,
                      transition: 'stroke-width var(--dur) var(--ease-out), fill var(--dur-slow) linear',
                    }}
                  />
                  <path d={d} fill={`url(#${id}-gloss)`} />
                  <path d={d} fill={`url(#${id}-hatch)`} />
                </g>
              )
            })}
          </g>
        </svg>
        <div className="pointer-events-none absolute inset-[20%] grid place-items-center text-center">
          <div
            key={lit?.key ?? 'total'}
            ref={middle}
            className="w-fit max-w-full animate-[center-in_220ms_var(--ease-out)]"
          >
            <p className="mx-auto flex w-fit max-w-full items-center gap-1.5 rounded-full border border-border-strong bg-surface-3/70 px-2.5 py-0.5 text-[11px] leading-4 text-muted">
              {lit && <span aria-hidden className="size-2 shrink-0 rounded-[3px]" style={{ background: lit.fill }} />}
              <span className="truncate">{show.title}</span>
            </p>
            <p
              className="num mt-[2cqw] leading-[1.15] font-semibold tracking-[-0.03em] whitespace-nowrap text-fg"
              style={{ fontSize: `${Math.min(9.2, 96 / text.length)}cqw` }}
            >
              {text}
            </p>
            {show.caption && (
              <p className="num mx-auto mt-0.5 max-w-[90%] text-xs leading-4 text-muted">{show.caption}</p>
            )}
            {show.href && (
              <Link
                href={show.href}
                className="pointer-events-auto mt-1 inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-xs font-medium text-accent underline-offset-2 hover:underline"
              >
                Ver detalles <ArrowUpRight className="size-3" aria-hidden />
              </Link>
            )}
          </div>
        </div>
      </div>
      {lit && (
        <div
          ref={tip}
          aria-hidden
          className="tip pointer-events-none absolute top-0 left-0 z-10 w-max max-w-[230px] min-w-[172px] animate-[dlg-fade_140ms_ease-out] rounded-xl px-3 py-2.5 text-xs transition-transform duration-200 ease-out"
        >
          <p className="mb-1.5 flex items-center gap-2 text-[13px] font-medium text-fg">
            <span className="size-2.5 shrink-0 rounded-[3px]" style={{ background: lit.fill }} />
            <span className="truncate">{lit.label}</span>
          </p>
          <p className="flex justify-between gap-5 text-muted">
            Importe <span className="num font-medium text-fg">{formatMoney(lit.amount, currency)}</span>
          </p>
          {lit.share !== null && (
            <p className="mt-0.5 flex justify-between gap-5 text-muted">
              Participación <span className="num font-medium text-fg">{lit.share} %</span>
            </p>
          )}
          {lit.parts && (
            <ul className="mt-1.5 space-y-0.5 border-t border-[var(--edge-hi)] pt-1.5 text-muted">
              {lit.parts.slice(0, lit.parts.length > LINES ? LINES - 1 : LINES).map((p, i) => (
                <li key={i} className="flex justify-between gap-5">
                  <span className="truncate">{p.label}</span>
                  <span className="num">{formatMoney(p.amount, currency)}</span>
                </li>
              ))}
              {lit.parts.length > LINES && <li>y {lit.parts.length - LINES + 1} más</li>}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}

/** Las partes mayores con su color y el resto junto: «Otros» nunca es una sola. */
export function toSlices(
  items: { key: string; label: string; amount: string; share: string | null; href?: string }[],
  { color = hue, top = TOP, others = 'Otros' }: { color?: (i: number) => string; top?: number; others?: string } = {},
): { slices: Slice[]; cut: number } {
  const cut = items.length > top ? top - 1 : top
  const slices: Slice[] = items.slice(0, cut).map((s, i) => ({
    key: s.key,
    label: s.label,
    amount: s.amount,
    share: s.share,
    href: s.href,
    fill: color(i),
  }))
  const rest = items.slice(cut)
  if (rest.length > 0) {
    const sum = (key: 'amount' | 'share', digits: number) =>
      rest.reduce((n, c) => n + Number(c[key] ?? 0), 0).toFixed(digits)
    slices.push({
      key: 'otros',
      label: `${others} ${rest.length}`,
      amount: sum('amount', 2),
      share: sum('share', 1),
      fill: color(top),
      parts: rest.map((r) => ({ label: r.label, amount: r.amount })),
    })
  }
  return { slices, cut }
}
