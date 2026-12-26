'use client'

import { ArrowDown, ArrowUp, ChevronRight, ChevronsUpDown, Pencil } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import * as React from 'react'
import {
  CellEditor,
  EditableCell,
  StatusMenu,
  type CellField,
  type OpenCell,
} from '@/components/invoices/invoice-quick'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { formatDate, formatMoney } from '@/lib/format'
import type { InvoiceFilters, SortParam } from '@/lib/invoice-list'
import { monthTitle, shortRange } from '@/lib/period'
import { editable, type QuickCan } from '@/lib/quick-edit'
import { cn } from '@/lib/utils'
import { loadInvoiceMonth } from '@/server/actions/invoices'
import type { InvoiceListItem, InvoiceMonth, InvoicePatch, InvoiceTotals } from '@/server/types'

type BusinessMark = { id: string; name: string; accent: string; can: QuickCan }
type Column = { key: SortParam; label: string; short?: string; cls: string; right?: boolean }

/** Las columnas se van guardando con el ancho; en el teléfono todo cabe en la primera y el total. */
const COLUMNS: Column[] = [
  { key: 'numero', label: 'Número', cls: 'md:w-[120px]' },
  { key: 'estado', label: 'Estado', cls: 'md:w-[156px] max-md:hidden' },
  { key: 'cliente', label: 'Cliente', cls: 'max-md:hidden' },
  { key: 'emision', label: 'Emisión', cls: 'max-lg:hidden' },
  { key: 'servicio', label: 'Período de servicio', short: 'Servicio', cls: 'max-xl:hidden' },
  { key: 'vence', label: 'Vencimiento', short: 'Vence', cls: 'max-xl:hidden' },
  { key: 'total', label: 'Total', cls: '', right: true },
  { key: 'pagado', label: 'Pagado', cls: 'max-lg:hidden', right: true },
  { key: 'saldo', label: 'Por cobrar', cls: 'max-md:hidden', right: true },
]
const PAD = 'px-3 first:pl-5 last:pr-5'

const byKey = (items: InvoiceListItem[]) => {
  const groups: Record<string, InvoiceListItem[]> = {}
  for (const i of items) (groups[i.month] ??= []).push(i)
  return groups
}

const mapRows = (rows: Record<string, InvoiceListItem[]>, fn: (i: InvoiceListItem) => InvoiceListItem) =>
  Object.fromEntries(Object.entries(rows).map(([month, list]) => [month, list.map(fn)]))

/**
 * Facturas agrupadas por mes, como la tabla de Notion: cada grupo se pliega y lleva sus sumas en las mismas columnas.
 * Los meses que no vinieron con la página se piden al abrirlos.
 */
export function InvoiceTable({
  items,
  months,
  filters,
  businesses,
  sort,
  noDate,
  openAll,
  today,
}: {
  items: InvoiceListItem[]
  months: InvoiceMonth[]
  filters: InvoiceFilters
  businesses: BusinessMark[]
  /** Orden actual y enlace de cada columna. */
  sort: { by: SortParam | null; desc: boolean; href: Record<SortParam, string> }
  /** Nombre del grupo sin fecha. */
  noDate: string
  openAll: boolean
  today: string
}) {
  const [rows, setRows] = React.useState(() => byKey(items))
  const [cell, setCell] = React.useState<OpenCell | null>(null)
  // Tras un cambio llegan otra vez las facturas de la página; las cargadas al abrir un mes se conservan.
  const [seen, setSeen] = React.useState(items)
  if (items !== seen) {
    setSeen(items)
    const fresh = new Map(items.map((i) => [i.id, i]))
    setRows((r) => ({ ...byKey(items), ...mapRows(r, (i) => fresh.get(i.id) ?? i) }))
  }
  const patch = (row: InvoicePatch) => setRows((r) => mapRows(r, (i) => (i.id === row.id ? { ...i, ...row } : i)))
  const [open, setOpen] = React.useState<ReadonlySet<string>>(
    () => new Set((openAll ? months.filter((m) => rows[m.month]) : months.slice(0, 1)).map((m) => m.month)),
  )
  // Se pueden abrir varios meses seguidos: cada uno lleva su propia carga.
  const [state, setState] = React.useState<Record<string, 'loading' | 'failed'>>({})

  async function load(month: InvoiceMonth) {
    setState((s) => ({ ...s, [month.month]: 'loading' }))
    const have = rows[month.month] ?? []
    // Con el grupo empezado por la página inicial se vuelve a pedir desde el principio: el orden es el mismo.
    const page = Math.floor(have.length / 100) + 1
    const res = await loadInvoiceMonth(filters, month.month, page).catch(() => null)
    if (!res?.ok) return setState((s) => ({ ...s, [month.month]: 'failed' }))
    setState((s) => Object.fromEntries(Object.entries(s).filter(([m]) => m !== month.month)))
    setRows((r) => {
      const now = r[month.month] ?? []
      const known = new Set(now.map((i) => i.id))
      return { ...r, [month.month]: [...now, ...res.data.filter((i) => !known.has(i.id))] }
    })
  }

  function toggle(month: InvoiceMonth) {
    if (!open.has(month.month) && !rows[month.month] && state[month.month] !== 'loading') void load(month)
    setOpen((now) => {
      const next = new Set(now)
      if (!next.delete(month.month)) next.add(month.month)
      return next
    })
  }

  const years = new Set(months.map((m) => m.month.slice(0, 4)))
  const several = businesses.length > 1

  return (
    <div className="overflow-x-auto border-t border-border">
      <table className="w-full text-left text-[13px]">
        <caption className="sr-only">Facturas por mes</caption>
        <thead className="text-xs text-subtle max-md:sr-only">
          <tr className="border-b border-border">
            {COLUMNS.map((c) => {
              const on = sort.by === c.key
              const Icon = !on ? ChevronsUpDown : sort.desc ? ArrowDown : ArrowUp
              return (
                <th
                  key={c.key}
                  scope="col"
                  aria-sort={on ? (sort.desc ? 'descending' : 'ascending') : undefined}
                  className={cn(PAD, 'py-1.5 font-medium', c.cls, c.right && 'text-right')}
                >
                  <Link
                    href={sort.href[c.key]}
                    scroll={false}
                    replace
                    aria-label={`${c.short ?? c.label}: ordenar`}
                    className={cn(
                      'group inline-flex h-7 items-center gap-1 rounded-md whitespace-nowrap transition-colors hover:text-fg',
                      on && 'text-fg',
                      c.right && 'flex-row-reverse',
                    )}
                  >
                    {c.short ?? c.label}
                    <Icon
                      aria-hidden
                      className={cn(
                        'size-3 transition-opacity',
                        !on && 'opacity-0 group-hover:opacity-70 group-focus-visible:opacity-70',
                      )}
                    />
                  </Link>
                </th>
              )
            })}
          </tr>
        </thead>
        {months.map((m, index) => {
          const isOpen = open.has(m.month)
          const list = rows[m.month]
          const year = m.month.slice(0, 4)
          const newYear = years.size > 1 && m.month !== 'none' && year !== months[index - 1]?.month.slice(0, 4)
          return (
            <React.Fragment key={m.month}>
              {newYear && (
                <tbody>
                  <tr>
                    <th
                      scope="rowgroup"
                      colSpan={COLUMNS.length}
                      className="num px-5 pt-5 pb-1.5 text-lg font-semibold tracking-tight text-fg"
                    >
                      {year}
                    </th>
                  </tr>
                </tbody>
              )}
              <tbody className="border-b border-border last:border-0">
                <MonthRow
                  month={m}
                  title={m.month === 'none' ? noDate : monthTitle(m.month)}
                  open={isOpen}
                  onToggle={() => toggle(m)}
                />
                {isOpen &&
                  (list ?? []).map((i, n) => (
                    <Row
                      key={i.id}
                      item={i}
                      index={n}
                      business={find(businesses, i.business_id)!}
                      marked={several}
                      today={today}
                      onSaved={patch}
                      onEdit={setCell}
                    />
                  ))}
                {isOpen && state[m.month] === 'loading' && (
                  <tr>
                    <td colSpan={COLUMNS.length} className="space-y-2 px-5 py-3" aria-label="Cargando facturas">
                      {Array.from({ length: Math.min(3, m.count) }, (_, n) => (
                        <Skeleton key={n} className="h-8 rounded-lg" />
                      ))}
                    </td>
                  </tr>
                )}
                {isOpen && state[m.month] !== 'loading' && (state[m.month] || (list && list.length < m.count)) && (
                  <tr>
                    <td colSpan={COLUMNS.length} className="px-5 py-3 text-center">
                      {state[m.month] && (
                        <p role="alert" className="mb-2 text-danger">
                          No se pudieron cargar las facturas de este mes.
                        </p>
                      )}
                      <Button size="sm" onClick={() => load(m)}>
                        {state[m.month] ? 'Reintentar' : `Cargar ${m.count - (list?.length ?? 0)} más`}
                      </Button>
                    </td>
                  </tr>
                )}
              </tbody>
            </React.Fragment>
          )
        })}
      </table>
      {cell && (
        <CellEditor
          key={`${cell.invoice.id}-${cell.field}`}
          cell={cell}
          today={today}
          onSaved={patch}
          onClose={() => setCell(null)}
        />
      )}
    </div>
  )
}

const find = (list: BusinessMark[], id: string) => list.find((b) => b.id === id)

/** Encabezado del mes: las sumas van en su columna y los borradores siempre aparte. */
function MonthRow({
  month: m,
  title,
  open,
  onToggle,
}: {
  month: InvoiceMonth
  title: string
  open: boolean
  onToggle: () => void
}) {
  const sums = (key: keyof Pick<InvoiceTotals, 'issued' | 'paid' | 'balance'>) =>
    m.totals.map((t) => (
      <span key={t.currency} className="block">
        {formatMoney(t[key], t.currency)}
      </span>
    ))
  const drafts = m.totals.filter((t) => t.draft_count > 0)
  // Una celda por columna, y no una que las abarque: así las sumas quedan alineadas aunque haya columnas ocultas.
  // El título se desborda sobre las celdas vacías de al lado.
  return (
    <tr className="group cursor-pointer bg-surface-2/45 transition-colors hover:bg-surface-2" onClick={onToggle}>
      <th scope="rowgroup" className="w-full max-w-0 py-0 pl-5 font-medium text-fg md:w-auto">
        <button type="button" aria-expanded={open} className="flex min-h-11 items-center gap-2.5 text-left">
          <ChevronRight
            aria-hidden
            className={cn('size-4 shrink-0 text-muted transition-transform duration-200', open && 'rotate-90')}
          />
          <span className="whitespace-nowrap">{title}</span>
          <span className="num rounded-md bg-surface-3 px-1.5 py-0.5 text-[11px] text-muted">
            {m.count}
            <span className="sr-only"> facturas</span>
          </span>
        </button>
      </th>
      <td className="max-md:hidden" />
      <td className={cn(PAD, 'num max-w-0 truncate py-2 text-xs text-muted max-md:hidden')}>
        {drafts.length > 0 && `${drafts.map((t) => formatMoney(t.drafts, t.currency)).join(' · ')} sin enviar`}
      </td>
      <td className="max-lg:hidden" />
      <td className="max-xl:hidden" />
      <td className="max-xl:hidden" />
      <td className={cn(PAD, 'num py-2 text-right font-semibold whitespace-nowrap text-fg')}>
        <span className="sr-only">Facturado </span>
        {sums('issued')}
      </td>
      <td className={cn(PAD, 'num py-2 text-right font-medium whitespace-nowrap text-muted max-lg:hidden')}>
        <span className="sr-only">Cobrado </span>
        {sums('paid')}
      </td>
      <td className={cn(PAD, 'num py-2 text-right font-medium whitespace-nowrap text-fg max-md:hidden')}>
        <span className="sr-only">Por cobrar </span>
        {sums('balance')}
      </td>
    </tr>
  )
}

function Row({
  item: i,
  index,
  business,
  marked,
  today,
  onSaved,
  onEdit,
}: {
  item: InvoiceListItem
  index: number
  business: BusinessMark
  /** Con varios negocios a la vista, cada factura lleva el color del suyo. */
  marked: boolean
  today: string
  onSaved: (row: InvoicePatch) => void
  onEdit: (cell: OpenCell) => void
}) {
  const router = useRouter()
  const href = `/invoices/${i.id}`
  const status = <StatusMenu invoice={i} can={business.can} today={today} onSaved={onSaved} />
  const allowed = editable(i, business.can)
  const issued = i.status === 'issued'
  // Un borrador también se debe: es trabajo hecho que falta enviar (D-087).
  const owed = i.status !== 'void'
  const cell = cn(PAD, 'py-2 whitespace-nowrap')
  const [, , , issue, service, due, , paid, balance] = COLUMNS
  const name = i.number ?? `la factura de ${i.client_name}`
  const change = (field: CellField, label: string, text: string, className?: string) => (
    <EditableCell
      label={`Cambiar ${label} de ${name}`}
      onOpen={(anchor, typed) => onEdit({ invoice: i, field, anchor, typed })}
      className={className}
    >
      {text}
    </EditableCell>
  )
  const totalText = formatMoney(i.total, i.currency)
  const paidText = issued && Number(i.paid) > 0 ? formatMoney(i.paid, i.currency) : '—'
  const balanceText = owed ? formatMoney(i.balance, i.currency) : '—'
  return (
    // La fila entera abre la factura con el ratón; con teclado y lector de pantalla, el enlace del número o del cliente.
    <tr
      onClick={(e) => {
        const target = e.target as HTMLElement
        // Los menús y editores viven fuera de la tabla, pero sus clics llegan hasta aquí.
        if (!e.currentTarget.contains(target) || target.closest('a, button')) return
        if (window.getSelection()?.toString()) return
        if (e.metaKey || e.ctrlKey) window.open(href, '_blank', 'noopener')
        else router.push(href)
      }}
      className={cn(
        'group cursor-pointer border-t border-border/70 transition-colors hover:bg-surface-2/60',
        index < 24 && 'rise',
        i.status === 'void' && 'opacity-60',
      )}
      style={index < 24 ? { ['--i' as string]: index } : undefined}
    >
      <th scope="row" className={cn(PAD, 'w-full max-w-0 py-2 font-normal md:w-auto md:max-w-none')}>
        <span className="flex items-center gap-2">
          {marked && (
            <span
              aria-hidden
              className="size-2 shrink-0 rounded-full"
              style={{ background: business.accent }}
              title={business.name}
            />
          )}
          {i.number ? (
            <>
              <Link href={href} className="num font-medium whitespace-nowrap text-fg group-hover:underline">
                {i.number}
              </Link>
              {allowed.number && (
                <EditableCell
                  label={`Cambiar el número ${i.number}`}
                  onOpen={(anchor, typed) => onEdit({ invoice: i, field: 'number', anchor, typed })}
                  className="mx-0 grid size-7 shrink-0 place-items-center px-0 text-subtle opacity-0 group-hover:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100"
                >
                  <Pencil aria-hidden className="size-3" />
                </EditableCell>
              )}
            </>
          ) : allowed.number ? (
            change('number', 'el número', 'Sin número', 'text-muted')
          ) : (
            <span className="text-muted">Sin número</span>
          )}
          {marked && <span className="sr-only">{business.name}</span>}
          <span className="md:hidden">{status}</span>
        </span>
        <span className="mt-0.5 block truncate text-xs text-muted md:hidden">
          <Link href={href}>{i.client_name}</Link> · {formatDate(i.issue_date, 'Sin fecha')}
        </span>
      </th>
      <td className={cn(cell, 'max-md:hidden')}>{status}</td>
      <td className={cn(cell, 'w-[30%] max-w-0 truncate text-fg max-md:hidden')} title={i.client_name}>
        <Link href={href} className="group-hover:underline">
          {i.client_name}
        </Link>
      </td>
      <td className={cn(cell, 'num text-muted', issue!.cls)}>{formatDate(i.issue_date)}</td>
      <td className={cn(cell, 'num text-muted', service!.cls)}>
        {shortRange(i.service_period_start, i.service_period_end) ?? '—'}
      </td>
      <td className={cn(cell, 'num', i.overdue ? 'text-danger' : 'text-muted', due!.cls)}>{formatDate(i.due_date)}</td>
      <td className={cn(cell, 'num text-right', i.status === 'draft' ? 'text-muted' : 'text-fg')}>
        {allowed.total ? change('total', 'el total', totalText) : totalText}
        {/* En el teléfono no caben las otras dos columnas: el saldo va debajo y también se cambia. */}
        {issued && Number(i.balance) > 0 && Number(i.paid) > 0 && (
          <span className="block text-xs text-muted md:hidden">
            {allowed.paid ? change('balance', 'por cobrar', `Debe ${balanceText}`) : `Debe ${balanceText}`}
          </span>
        )}
      </td>
      <td className={cn(cell, 'num text-right text-muted', paid!.cls)}>
        {allowed.paid ? change('paid', 'lo pagado', paidText) : paidText}
      </td>
      <td
        className={cn(
          cell,
          'num text-right',
          owed && Number(i.balance) > 0 ? 'font-medium text-fg' : 'text-subtle',
          balance!.cls,
        )}
      >
        {allowed.paid ? change('balance', 'por cobrar', balanceText) : balanceText}
      </td>
    </tr>
  )
}
