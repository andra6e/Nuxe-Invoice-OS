'use client'

import { ArrowRight, ArrowUpRight, ChartPie } from 'lucide-react'
import Link from 'next/link'
import * as React from 'react'
import { Amount } from '@/components/ui/amount'
import { EmptyState } from '@/components/ui/empty-state'
import { Panel, PanelHeader } from '@/components/ui/panel'
import { Segmented } from '@/components/ui/segmented'
import { change } from '@/lib/analytics'
import { donutArcs } from '@/lib/donut'
import { formatMoney } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { Generated } from '@/server/types'

type Client = Generated['clients'][number]
type Slice = { key: string; label: string; amount: string; share: string | null; fill: string }

const W = 380
const H = 280
const C = { x: W / 2, y: H / 2 }
const R = 106
const BAND = 22
const TOP = 7
const hue = (i: number) => (i < TOP ? `var(--cat-${i + 1})` : 'var(--border-strong)')
const pctText = (n: number) => `${Math.abs(n).toLocaleString('en-US')} %`

/**
 * Cuánto aporta cada cliente a la cifra del criterio elegido. La suma siempre es la del indicador: por quien paga o por
 * cliente final se reparte el mismo dinero, nunca se cuenta dos veces.
 */
export function ClientBreakdown({
  title,
  by,
  noun,
  payer,
  end,
  before,
  href,
  detail,
}: {
  title: string
  by: string
  /** «factura» o «cobro», con su plural. */
  noun: [string, string]
  payer: Generated
  /** El mismo total repartido por cliente final; null si no hay trabajo a través de agencias. */
  end: Generated | null
  /** Con qué se compara: «el mes anterior». */
  before: string
  /** Todos los clientes. */
  href: string
  detail: string
}) {
  const [who, setWho] = React.useState<'payer' | 'end'>('payer')
  const data = who === 'end' && end ? end : payer
  const { currency } = data
  const clients = data.clients.filter((c) => Number(c.amount) > 0)
  const cut = clients.length > TOP ? TOP - 1 : TOP // «Otros» nunca es un solo cliente
  const slices: Slice[] = clients
    .slice(0, cut)
    .map((c, i) => ({ key: c.id, label: c.name, amount: c.amount, share: c.share, fill: hue(i) }))
  const rest = clients.slice(cut)
  if (rest.length > 0) {
    const sum = (key: 'amount' | 'share', digits: number) =>
      rest.reduce((n, c) => n + Number(c[key] ?? 0), 0).toFixed(digits)
    slices.push({
      key: 'otros',
      label: `Otros ${rest.length}`,
      amount: sum('amount', 2),
      share: sum('share', 1),
      fill: hue(TOP),
    })
  }
  const [active, setActive] = React.useState<string | null>(null)
  // Sin nadie señalado se ilumina el cliente mayor.
  const lit = slices.find((s) => s.key === active) ?? slices[0]
  const diff = change(data.total, data.previous ?? undefined)

  return (
    <Panel className="rise flex flex-col" style={{ ['--i' as string]: 4 }}>
      <PanelHeader
        icon={<ChartPie />}
        title={title}
        description={by}
        actions={
          end && (
            <Segmented
              label="Agrupar por"
              value={who}
              onChange={setWho}
              options={[
                { value: 'payer', label: 'Quien paga' },
                { value: 'end', label: 'Cliente final' },
              ]}
            />
          )
        }
      />
      {!lit ? (
        <EmptyState title="Nada en este período" className="flex-1 border-t border-border" />
      ) : (
        <>
          <Donut slices={slices} lit={lit} currency={currency} onLight={setActive}>
            <span className="rounded-full border border-border bg-surface-2 px-2.5 py-0.5 text-[11px] text-muted">
              Total
            </span>
            <p className="num mt-1.5 text-[25px] leading-8 font-semibold tracking-[-0.02em] text-fg">
              <Amount value={data.total} currency={currency} />
            </p>
            <p className="mx-auto max-w-[130px] text-[11px] leading-4 text-muted">
              {diff === null ? (
                'Sin datos comparables'
              ) : (
                <>
                  <span className={cn('num font-medium', diff < 0 ? 'text-expense' : 'text-success')}>
                    {pctText(diff)}
                  </span>{' '}
                  {diff < 0 ? 'menos' : 'más'} que {before}
                </>
              )}
            </p>
            <Link
              href={detail}
              className="pointer-events-auto mt-1 inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[11px] font-medium text-accent hover:underline"
            >
              Ver detalles <ArrowUpRight className="size-3" aria-hidden />
            </Link>
          </Donut>
          <ul className="border-t border-border px-2.5 py-2">
            {clients.slice(0, cut).map((c, i) => (
              <Row
                key={c.id}
                client={c}
                fill={hue(i)}
                currency={currency}
                noun={noun}
                on={lit.key === c.id}
                onLight={setActive}
              />
            ))}
          </ul>
          <Link
            href={href}
            onPointerEnter={() => rest.length > 0 && setActive('otros')}
            onPointerLeave={() => setActive(null)}
            className="group mt-auto flex h-11 items-center gap-2 border-t border-border px-5 text-[13px] font-medium text-muted transition-colors hover:text-fg"
          >
            Ver todos los clientes
            <span className="num text-subtle">{clients.length}</span>
            <ArrowRight className="ml-auto size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </Link>
        </>
      )}
    </Panel>
  )
}

function Donut({
  slices,
  lit,
  currency,
  onLight,
  children,
}: {
  slices: Slice[]
  lit: Slice
  currency: string
  onLight: (key: string | null) => void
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
    <div className="relative mx-auto mb-3 w-full max-w-[400px]">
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
            className="animate-[draw_var(--dur-chart)_var(--ease-chart)]"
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
                style={{
                  filter: on ? `drop-shadow(0 0 9px color-mix(in oklab, ${s.fill} 60%, transparent))` : undefined,
                  transition:
                    'stroke-dasharray var(--dur-chart) var(--ease-chart), stroke-dashoffset var(--dur-chart) var(--ease-chart), stroke-width var(--dur) var(--ease-out), opacity var(--dur) linear',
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
        className="glass num pointer-events-none absolute flex -translate-x-1/2 -translate-y-1/2 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap text-fg transition-[left,top] duration-200 ease-out"
        style={{ left: `${(pill.x / W) * 100}%`, top: `${(pill.y / H) * 100}%` }}
      >
        <span className="size-2 rounded-full" style={{ background: lit.fill }} />
        {formatMoney(lit.amount, currency)}
        <span className="text-muted">{lit.share ?? 0} %</span>
      </div>
    </div>
  )
}

function Row({
  client: c,
  fill,
  currency,
  noun,
  on,
  onLight,
}: {
  client: Client
  fill: string
  currency: string
  noun: [string, string]
  on: boolean
  onLight: (key: string | null) => void
}) {
  const diff = change(c.amount, c.previous ?? undefined)
  return (
    <li>
      <Link
        href={`/clients/${c.id}`}
        onPointerEnter={() => onLight(c.id)}
        onPointerLeave={() => onLight(null)}
        onFocus={() => onLight(c.id)}
        onBlur={() => onLight(null)}
        className={cn(
          'grid grid-cols-[10px_minmax(0,1fr)_auto] items-center gap-x-3 rounded-lg px-2.5 py-1.5 text-[13px] transition-colors',
          on && 'bg-surface-2/70',
        )}
      >
        <span aria-hidden className="size-2.5 rounded-full" style={{ background: fill }} />
        <span className="truncate text-fg">{c.name}</span>
        <span className="num font-medium text-fg">{formatMoney(c.amount, currency)}</span>
        <span className="num col-start-2 truncate text-[11px] text-muted">
          {c.count} {c.count === 1 ? noun[0] : noun[1]}
          {c.via && ` · vía ${c.via}`}
          {diff !== null && diff !== 0 && (
            <span className={diff < 0 ? 'text-expense' : 'text-success'}>
              {' '}
              · {diff < 0 ? '−' : '+'}
              {pctText(diff)}
            </span>
          )}
        </span>
        <span className="num text-right text-[11px] text-muted">{c.share ?? 0} %</span>
        <span aria-hidden className="col-span-2 col-start-2 mt-1 h-[3px] overflow-hidden rounded-full bg-surface-3">
          <span
            className="block h-full origin-left animate-[meter-grow_var(--dur-chart)_var(--ease-chart)] rounded-full transition-[width] duration-500"
            style={{ width: `${Number(c.share ?? 0)}%`, background: fill }}
          />
        </span>
      </Link>
    </li>
  )
}
