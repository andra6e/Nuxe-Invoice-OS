'use client'

import { ArrowRight, ArrowUpRight, ChartPie } from 'lucide-react'
import Link from 'next/link'
import * as React from 'react'
import { Donut, toSlices } from '@/components/charts/donut'
import { hue } from '@/components/charts/palette'
import { Motes } from '@/components/motion/ambient'
import { Amount } from '@/components/ui/amount'
import { EmptyState } from '@/components/ui/empty-state'
import { Panel, PanelHeader } from '@/components/ui/panel'
import { Segmented } from '@/components/ui/segmented'
import { change } from '@/lib/analytics'
import { formatMoney } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { Generated } from '@/server/types'

type Client = Generated['clients'][number]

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
  const { slices, cut } = toSlices(clients.map((c) => ({ key: c.id, label: c.name, amount: c.amount, share: c.share })))
  const rest = clients.length - cut
  const [active, setActive] = React.useState<string | null>(null)
  // Sin nadie señalado se ilumina el cliente mayor.
  const lit = slices.find((s) => s.key === active) ?? slices[0]
  const diff = change(data.total, data.previous ?? undefined)

  return (
    <Panel className="rise relative isolate flex flex-col" style={{ ['--i' as string]: 7 }}>
      <Motes set="donut" className="bottom-auto h-[330px]" />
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
              <Amount value={data.total} currency={currency} intro />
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
          <ul className="rows-in border-t border-border px-2.5 py-2">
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
            onPointerEnter={() => rest > 0 && setActive('otros')}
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
            className="grow-x block h-full rounded-full transition-[width] duration-500"
            style={{ width: `${Number(c.share ?? 0)}%`, background: fill }}
          />
        </span>
      </Link>
    </li>
  )
}
