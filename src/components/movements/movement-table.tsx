import { ArrowDownLeft, ArrowUpRight } from 'lucide-react'
import Link from 'next/link'
import { Badge } from '@/components/ui/badge'
import { formatDate, formatMoney, formatRate } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { Movement } from '@/server/types'

export const movementHref = (m: Pick<Movement, 'kind' | 'source_id'>) =>
  m.kind === 'in' ? `/payments/${m.source_id}` : `/expenses/${m.source_id}`

/** Quién pagó o a quién se le pagó; si no se sabe, qué fue. */
export const movementTitle = (m: Movement) =>
  m.kind === 'in' ? (m.client ?? 'Cobro') : (m.vendor ?? m.description ?? m.category ?? 'Gasto')

/** Como se dice de viva voz: 26.10 lempiras por dólar, no 0.0383 dólares por lempira. */
const rateText = (rate: string) => formatRate(Number(rate) < 1 ? (1 / Number(rate)).toFixed(4) : rate)

function origin(m: Movement) {
  if (m.kind === 'in')
    return m.invoices.length ? m.invoices.map((i) => i.number).join(', ') : (m.reference ?? 'Sin aplicar a facturas')
  return (m.vendor ? m.description : null) ?? m.reference ?? ''
}

/** Entradas y salidas de dinero con su origen. Una sola tabla: en el teléfono las columnas se pliegan en la primera. */
export function MovementTable({
  items,
  businesses,
  currency,
  detailed,
}: {
  items: Movement[]
  businesses: { id: string; name: string }[]
  /** Moneda del reporte, para la conversión. */
  currency: string
  /** Con método, moneda original y tasa. */
  detailed?: boolean
}) {
  const name = (id: string) => businesses.find((b) => b.id === id)?.name ?? ''
  const several = businesses.length > 1
  const head = 'px-3 py-2.5 font-medium first:pl-5 last:pr-5'
  const cell = 'px-3 py-2.5 first:pl-5 last:pr-5'
  return (
    <div className="overflow-x-auto border-t border-border">
      <table className="w-full text-left text-[13px]">
        <thead className="text-xs text-subtle max-md:sr-only">
          <tr className="border-b border-border">
            <th scope="col" className={cn(head, 'w-[116px]')}>
              Fecha
            </th>
            <th scope="col" className={head}>
              Descripción
            </th>
            <th scope="col" className={head}>
              {detailed ? 'Categoría o método' : 'Categoría'}
            </th>
            {several && (
              <th scope="col" className={cn(head, 'max-lg:hidden')}>
                Negocio
              </th>
            )}
            <th scope="col" className={head}>
              Estado
            </th>
            <th scope="col" className={cn(head, 'text-right')}>
              Importe
            </th>
          </tr>
        </thead>
        <tbody className="rows-in divide-y divide-border">
          {items.map((m) => {
            const isIn = m.kind === 'in'
            const isVoid = m.status === 'void'
            const Icon = isIn ? ArrowDownLeft : ArrowUpRight
            const category = [isIn ? 'Cobro' : m.category, detailed && m.method].filter(Boolean).join(' · ')
            return (
              <tr key={`${m.kind}-${m.id}`} className="group transition-colors hover:bg-surface-2/50">
                <td className={cn(cell, 'num whitespace-nowrap text-muted max-md:hidden')}>
                  {formatDate(m.date, 'Sin fecha')}
                </td>
                <th scope="row" className={cn(cell, 'relative w-full max-w-0 font-normal md:w-[38%]')}>
                  <span className="flex items-center gap-3">
                    <span
                      aria-hidden
                      className={cn(
                        'grid size-8 shrink-0 place-items-center rounded-full border border-border bg-surface-2',
                        isVoid ? 'text-subtle' : isIn ? 'text-success' : 'text-expense',
                      )}
                    >
                      <Icon className="size-4 stroke-[1.8]" />
                    </span>
                    <span className="min-w-0">
                      <Link
                        href={movementHref(m)}
                        className="block truncate font-medium text-fg group-hover:underline after:absolute after:inset-0"
                      >
                        <span className="sr-only">{isIn ? 'Entrada: ' : 'Salida: '}</span>
                        {movementTitle(m)}
                      </Link>
                      <span className="block truncate text-xs text-muted">
                        <span className="num md:hidden">{formatDate(m.date, 'Sin fecha')} · </span>
                        {origin(m) || category}
                      </span>
                    </span>
                  </span>
                </th>
                <td className={cn(cell, 'max-w-[180px] truncate text-muted max-md:hidden')}>{category || '—'}</td>
                {several && (
                  <td className={cn(cell, 'max-w-[170px] truncate text-muted max-lg:hidden')}>{name(m.business_id)}</td>
                )}
                <td className={cn(cell, 'max-md:hidden')}>
                  <Status m={m} />
                </td>
                <td className={cn(cell, 'num text-right whitespace-nowrap')}>
                  <span
                    className={cn(
                      'font-medium',
                      isVoid ? 'text-subtle line-through' : isIn ? 'text-success' : 'text-fg',
                    )}
                  >
                    {isIn ? '+' : '−'}
                    {formatMoney(m.amount, m.currency)}
                  </span>
                  {isVoid && <span className="block text-xs text-danger md:hidden">Anulado</span>}
                  {m.currency !== currency && !isVoid && (
                    <span className="block text-xs text-muted">
                      {m.converted === null ? `Sin tasa a ${currency}` : formatMoney(m.converted, currency)}
                      {detailed && m.rate && ` · tasa ${rateText(m.rate)}`}
                    </span>
                  )}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function Status({ m }: { m: Movement }) {
  if (m.status === 'void') return <Badge tone="danger">Anulado</Badge>
  return <Badge tone={m.kind === 'in' ? 'success' : 'neutral'}>{m.kind === 'in' ? 'Cobrado' : 'Pagado'}</Badge>
}
