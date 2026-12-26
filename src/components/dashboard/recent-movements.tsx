'use client'

import { ArrowDown, ArrowRight, ArrowUp, ChevronsUpDown, History, LoaderCircle, Search } from 'lucide-react'
import Link from 'next/link'
import * as React from 'react'
import { MovementStatus } from '@/components/movements/movement-table'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { Input, NativeSelect } from '@/components/ui/field'
import { Panel, PanelHeader } from '@/components/ui/panel'
import { formatDate, formatMoney } from '@/lib/format'
import {
  movementHref,
  movementRef,
  movementTitle,
  sortMovements,
  type MovementFilter,
  type MovementSort,
} from '@/lib/movements'
import { cn } from '@/lib/utils'
import { findMovements } from '@/server/actions/movements'
import type { Movement, MovementPage } from '@/server/types'

const FILTERS: [MovementFilter, string][] = [
  ['todos', 'Todos'],
  ['entradas', 'Entradas'],
  ['salidas', 'Salidas'],
  ['anulados', 'Anulados'],
]

type Found = { key: string; page: MovementPage | null; error: string | null }

/** Los últimos movimientos. Buscar y filtrar consulta todo el historial; ordenar solo reacomoda las filas a la vista. */
export function RecentMovements({
  initial,
  businesses,
  businessId,
  currency,
}: {
  initial: MovementPage
  businesses: { id: string; name: string }[]
  /** Negocio elegido, o null en consolidado. */
  businessId: string | null
  currency: string
}) {
  const [q, setQ] = React.useState('')
  const [kind, setKind] = React.useState<MovementFilter>('todos')
  const [sort, setSort] = React.useState<{ by: MovementSort; dir: 1 | -1 } | null>(null)
  const [found, setFound] = React.useState<Found | null>(null)
  const text = q.trim()
  const idle = text === '' && kind === 'todos'
  const key = [text, kind, businessId, currency].join('|')

  React.useEffect(() => {
    if (idle) return
    let live = true
    const timer = setTimeout(async () => {
      const result = await findMovements({ q: text, tipo: kind, moneda: currency, negocio: businessId }).catch(
        () => null,
      )
      if (!live) return
      setFound({
        key,
        page: result?.ok ? result.data : null,
        error: result?.ok ? null : (result?.error ?? 'No se pudo buscar. Inténtalo de nuevo'),
      })
    }, 280)
    return () => {
      live = false
      clearTimeout(timer)
    }
  }, [idle, key, text, kind, currency, businessId])

  const pending = !idle && found?.key !== key
  const error = !idle && !pending ? found?.error : null
  // Mientras llega la búsqueda se quedan las filas anteriores, atenuadas.
  const page = idle ? initial : (found?.page ?? (pending ? initial : null))
  const items = page ? (sort ? sortMovements(page.items, sort.by, sort.dir) : page.items) : []
  const several = businesses.length > 1 && !businessId
  const all = `/movements?${new URLSearchParams({ periodo: 'todo', ...(text && { q: text }), ...(kind !== 'todos' && { tipo: kind }) })}`

  // Primer clic, de menor a mayor; segundo, al revés; tercero, el orden de siempre.
  const toggle = (by: MovementSort) =>
    setSort((s) => (s?.by !== by ? { by, dir: 1 } : s.dir === 1 ? { by, dir: -1 } : null))
  const column = (by: MovementSort, label: string, className?: string) => {
    const on = sort?.by === by
    const Icon = on ? (sort.dir === 1 ? ArrowUp : ArrowDown) : ChevronsUpDown
    return (
      <th
        scope="col"
        aria-sort={on ? (sort.dir === 1 ? 'ascending' : 'descending') : undefined}
        className={cn(
          'border-y border-border bg-bg/35 px-3 py-0 font-normal first:rounded-l-[10px] first:border-l last:rounded-r-[10px] last:border-r',
          className,
        )}
      >
        <button
          type="button"
          onClick={() => toggle(by)}
          className={cn('inline-flex h-9 items-center gap-1.5 transition-colors hover:text-fg', on && 'text-fg')}
        >
          {label}
          <Icon className="size-3.5 text-subtle" aria-hidden />
        </button>
      </th>
    )
  }

  return (
    <Panel deep className="rise @container" style={{ ['--i' as string]: 7 }}>
      <PanelHeader
        icon={<History />}
        title="Movimientos recientes"
        actions={
          <div role="search" aria-label="Movimientos recientes" className="flex flex-wrap items-center gap-2">
            <div className="relative w-full min-w-[130px] flex-1 @2xl:w-[230px]">
              {pending ? (
                <LoaderCircle
                  className="absolute top-1/2 left-3 size-4 -translate-y-1/2 animate-spin text-subtle"
                  aria-hidden
                />
              ) : (
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle"
                  aria-hidden
                />
              )}
              <Input
                type="search"
                aria-label="Buscar movimientos"
                placeholder="Buscar"
                maxLength={100}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                className="bg-bg/40 pl-9"
              />
            </div>
            <NativeSelect
              aria-label="Tipo de movimiento"
              value={kind}
              onChange={(e) => setKind(e.target.value as MovementFilter)}
              className="w-auto"
            >
              {FILTERS.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </NativeSelect>
            <Button asChild>
              <Link href={all}>
                <span className="@max-md:sr-only">Ver todos</span> <ArrowRight aria-hidden />
              </Link>
            </Button>
          </div>
        }
      />
      {error ? (
        <p role="alert" className="border-t border-border px-5 py-8 text-center text-[13px] text-danger">
          {error}
        </p>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<History />}
          title={idle ? 'Sin movimientos' : 'Ningún movimiento coincide'}
          className={cn('border-t border-border transition-opacity', pending && 'opacity-50')}
        />
      ) : (
        <div className={cn('px-3 pb-2 transition-opacity', pending && 'opacity-50')} aria-busy={pending}>
          <table className="w-full border-separate border-spacing-0 text-left text-[13px]">
            <caption className="sr-only">Movimientos de dinero más recientes, en su moneda original</caption>
            <thead className="text-xs text-muted @max-2xl:sr-only">
              <tr>
                {column('ref', 'Referencia', 'w-[13%]')}
                {column('title', 'Descripción', 'w-[34%]')}
                {column('date', 'Fecha', 'w-[13%]')}
                {column('category', 'Categoría', 'w-[19%]')}
                {column('amount', 'Importe', 'w-[12%]')}
                {column('status', 'Estado', 'w-[9%]')}
              </tr>
            </thead>
            <tbody
              key={idle ? 'recientes' : found?.key}
              className="rows-in [&>tr:not(:last-child)>*]:border-b [&>tr>*]:border-border"
            >
              {items.map((m) => (
                <Row
                  key={`${m.kind}-${m.id}`}
                  m={m}
                  currency={currency}
                  business={several ? businesses.find((b) => b.id === m.business_id)?.name : undefined}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="sr-only" role="status">
        {!idle && !pending && page && `${page.total} ${page.total === 1 ? 'movimiento' : 'movimientos'}`}
      </p>
    </Panel>
  )
}

function Row({ m, currency, business }: { m: Movement; currency: string; business?: string }) {
  const isIn = m.kind === 'in'
  const isVoid = m.status === 'void'
  const category = isIn ? 'Cobro' : (m.category ?? 'Sin categoría')
  const title = movementTitle(m)
  const extra = [!isIn && m.vendor && m.description, business].filter(Boolean).join(' · ')
  const date = formatDate(m.date, 'Sin fecha')
  const cell = 'px-3 py-2.5'
  return (
    <tr className="group relative transition-colors hover:bg-surface-3/40">
      <td className={cn(cell, 'num max-w-0 truncate text-muted @max-2xl:hidden')}>{movementRef(m)}</td>
      <th scope="row" className={cn(cell, 'w-full max-w-0 font-normal @2xl:w-auto')}>
        <Link
          href={movementHref(m)}
          className="block truncate font-medium text-fg group-hover:underline after:absolute after:inset-0"
        >
          <span className="sr-only">{isIn ? 'Entrada: ' : 'Salida: '}</span>
          {title}
          {extra && <span className="font-normal text-muted @max-2xl:hidden"> · {extra}</span>}
        </Link>
        <span className="num block truncate text-xs text-muted @2xl:hidden">
          {date} · {category}
        </span>
      </th>
      <td className={cn(cell, 'num whitespace-nowrap text-muted @max-2xl:hidden')}>{date}</td>
      <td className={cn(cell, 'max-w-0 @max-2xl:hidden')}>
        <span className="flex items-center gap-2.5">
          <span
            aria-hidden
            className="size-2.5 shrink-0 rounded-[3px]"
            style={{ background: isIn ? 'var(--line-in)' : 'var(--line-out)' }}
          />
          <span className="truncate text-fg">{category}</span>
        </span>
      </td>
      <td className={cn(cell, 'num whitespace-nowrap @max-2xl:text-right')}>
        <span
          className={cn('font-medium', isVoid ? 'text-subtle line-through' : isIn ? 'text-success' : 'text-expense')}
        >
          {isIn ? '+' : '−'}
          {formatMoney(m.amount, m.currency)}
        </span>
        {m.currency !== currency && !isVoid && (
          <span className="block text-xs text-muted">
            {m.converted === null ? `Sin tasa a ${currency}` : formatMoney(m.converted, currency)}
          </span>
        )}
        {isVoid && <span className="block text-xs text-danger @2xl:hidden">Anulado</span>}
      </td>
      <td className={cn(cell, '@max-2xl:hidden')}>
        <MovementStatus m={m} />
      </td>
    </tr>
  )
}
