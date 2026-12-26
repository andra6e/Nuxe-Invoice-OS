'use client'

import Link from 'next/link'
import { Tooltip } from '@/components/ui/tooltip'
import { niceTicks } from '@/lib/chart'
import { formatMoney } from '@/lib/format'
import { cn } from '@/lib/utils'

export type Column = { key: string; label: string; title: string; amount: string; note?: string; href?: string }

/**
 * Columnas de una sola medida desde cero. Con pocas, cada una lleva su importe encima; con muchas, eje a la izquierda y
 * el importe al señalar o enfocar la columna.
 */
export function Columns({
  items,
  currency,
  fill,
  height = 200,
}: {
  items: Column[]
  currency: string
  fill: string
  height?: number
}) {
  const few = items.length <= 6
  const ticks = niceTicks(Math.max(0, ...items.map((i) => Number(i.amount))))
  const top = ticks.at(-1) || 1
  const every = Math.ceil(items.length / 14)
  return (
    <div className="px-5 pb-4">
      <div className={cn('relative', few ? 'pt-6' : 'pt-2 pl-12')}>
        {!few && (
          <div aria-hidden className="absolute inset-x-0 top-2" style={{ height }}>
            {ticks.map((t) => (
              <div key={t} className="absolute inset-x-0" style={{ bottom: `${(t / top) * 100}%` }}>
                <span className="num absolute -top-2 left-0 w-10 text-right text-[11px] leading-4 text-subtle">
                  {formatMoney(t, currency, { compact: true })}
                </span>
                <span className="absolute right-0 left-12 border-t border-border" />
              </div>
            ))}
          </div>
        )}
        <ul className={cn('relative flex', few && 'border-b border-border')} style={{ height }}>
          {items.map((c, i) => {
            const amount = formatMoney(c.amount, currency)
            const share = Math.max(0, Number(c.amount)) / top
            const bar = (
              <>
                <span className="sr-only">
                  {c.title}: {amount}
                  {c.note && `, ${c.note}`}
                </span>
                <span
                  aria-hidden
                  className="relative w-full max-w-[44px] transition-[height] duration-500 ease-out"
                  style={{ height: `${share * 100}%`, minHeight: share > 0 ? 3 : 0 }}
                >
                  <span
                    className="grow-y block h-full rounded-t-[4px] transition-[filter] group-hover:brightness-115 group-focus-visible:brightness-115"
                    style={{ background: fill, ['--i' as string]: i }}
                  />
                  {few && (
                    <span className="num absolute bottom-full left-1/2 -translate-x-1/2 pb-1 text-xs font-medium whitespace-nowrap text-fg">
                      {Number(c.amount) ? (
                        <>
                          <span className="sm:hidden">{formatMoney(c.amount, currency, { compact: true })}</span>
                          <span className="max-sm:hidden">{amount}</span>
                        </>
                      ) : (
                        <span className="font-normal text-subtle">—</span>
                      )}
                    </span>
                  )}
                </span>
              </>
            )
            const cls =
              'group flex h-full items-end justify-center rounded-md px-[12%] transition-colors hover:bg-surface-2/50'
            const line = c.href ? (
              <Link href={c.href} className={cls}>
                {bar}
              </Link>
            ) : (
              <div className={cls}>{bar}</div>
            )
            return (
              <li key={c.key} className="min-w-0 flex-1">
                <Tooltip
                  side="top"
                  content={
                    <>
                      <span className="block text-muted">{c.title}</span>
                      <span className="num block">{amount}</span>
                      {c.note && <span className="block text-muted">{c.note}</span>}
                    </>
                  }
                >
                  {line}
                </Tooltip>
              </li>
            )
          })}
        </ul>
        <div aria-hidden className="flex pt-2 text-[11px] text-subtle">
          {items.map((c, i) => (
            <span key={c.key} className="min-w-0 flex-1 text-center">
              {(items.length - 1 - i) % every === 0 && (
                <>
                  <span className={few ? 'text-muted' : ''}>{c.label}</span>
                  {few && c.note && (
                    <span className="num block">
                      {c.note.split(' ')[0]}
                      <span className="max-sm:hidden"> {c.note.split(' ').slice(1).join(' ')}</span>
                    </span>
                  )}
                </>
              )}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}
