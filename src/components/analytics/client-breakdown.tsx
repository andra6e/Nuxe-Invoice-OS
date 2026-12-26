'use client'

import { ArrowRight, ChartPie } from 'lucide-react'
import Link from 'next/link'
import * as React from 'react'
import { Donut, toSlices, useSlice } from '@/components/charts/donut'
import { hue } from '@/components/charts/palette'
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
  const { slices, cut } = toSlices(
    clients.map((c) => ({ key: c.id, label: c.name, amount: c.amount, share: c.share, href: `/clients/${c.id}` })),
  )
  const rest = clients.length - cut
  const state = useSlice()
  const diff = change(data.total, data.previous ?? undefined)

  return (
    <Panel deep className="rise @container flex flex-col" style={{ ['--i' as string]: 4 }}>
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
      {slices.length === 0 ? (
        <EmptyState title="Nada en este período" className="flex-1 border-t border-border" />
      ) : (
        <>
          <div className="grid grid-cols-1 border-t border-border @3xl:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
            <div className="flex p-3">
              <Donut
                slices={slices}
                state={state}
                currency={currency}
                label={title}
                center={{
                  title: 'Total',
                  amount: data.total,
                  caption:
                    diff === null ? (
                      'Sin datos comparables'
                    ) : (
                      <>
                        <span className={cn('font-medium', diff < 0 ? 'text-expense' : 'text-success')}>
                          {pctText(diff)}
                        </span>{' '}
                        {diff < 0 ? 'menos' : 'más'} que {before}
                      </>
                    ),
                  href: detail,
                }}
              />
            </div>
            <ul className="rows-in self-center px-2.5 py-2">
              {clients.slice(0, cut).map((c, i) => (
                <Row
                  key={c.id}
                  client={c}
                  fill={hue(i)}
                  currency={currency}
                  noun={noun}
                  on={state.active === c.id}
                  onLight={state.over}
                />
              ))}
            </ul>
          </div>
          <Link
            href={href}
            onPointerEnter={() => rest > 0 && state.over('otros')}
            onPointerLeave={() => state.over(null)}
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
