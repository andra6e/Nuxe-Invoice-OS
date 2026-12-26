import { ArrowDown, ArrowUp, Download, TriangleAlert, X } from 'lucide-react'
import Link from 'next/link'
import { Suspense } from 'react'
import { Button } from '@/components/ui/button'
import { BASIS, change, convertedLabel, type Basis, type RowKind } from '@/lib/analytics'
import { formatDate, formatMoney } from '@/lib/format'
import { can } from '@/lib/permissions'
import { cn } from '@/lib/utils'
import type { ReportParams } from '@/server/report-params'
import type { Analytics, PeriodMetrics } from '@/server/types'
import { PrintButton } from './print-button'
import { ReportFilters } from './report-filters'

export const rangeText = (r: { from: string | null; to: string | null }) =>
  r.from && r.to ? `${formatDate(r.from)} – ${formatDate(r.to)}` : 'Todo el historial'

/** Encabezado de todo reporte: negocio, fechas, base, conversión y filtros. También sale impreso. */
export function ReportHeader({
  params: p,
  basis,
  kind,
  clientName,
  csv,
  pathname,
  extra,
}: {
  params: ReportParams
  /** Con selector de base. */
  basis?: Basis
  kind?: RowKind
  clientName?: string
  /** Consulta del CSV; sin ella no se ofrece. */
  csv?: string
  pathname: string
  /** Un dato más junto al negocio y las fechas. */
  extra?: React.ReactNode
}) {
  const exportable = (p.business ? [p.business] : p.readable).every((b) => can(b.permissions, 'analytics.export'))
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="flex flex-wrap gap-x-4 text-[13px] text-muted">
            <span>
              {p.business ? p.business.name : 'Todos los negocios'} · {rangeText(p.period)}
            </span>
            {extra}
          </p>
          {/* En papel no hay filtros a la vista: ahí la base y la conversión van escritas. */}
          <p className="hidden text-xs text-muted print:block">
            {basis && `${BASIS[basis].hint} `}
            {convertedLabel(p.currency)}.
          </p>
        </div>
        <Suspense>
          <ReportFilters
            period={p.period}
            years={p.years}
            basis={basis}
            kind={kind}
            currency={p.currency}
            currencies={p.currencies}
          />
        </Suspense>
      </div>
      {(p.clientId || csv) && (
        <div className="flex flex-wrap items-center gap-2">
          {p.clientId && (
            <Link
              href={`${pathname}?${p.query({ cliente: null, tipo: kind ?? null })}`}
              className="inline-flex h-8 max-w-full items-center gap-1.5 rounded-[10px] border border-accent/25 bg-accent-soft px-2.5 text-[13px] text-accent"
            >
              <span className="truncate">Cliente: {clientName ?? 'elegido'}</span>
              <X className="no-print size-3.5 shrink-0" aria-label="Quitar filtro de cliente" />
            </Link>
          )}
          {csv && exportable && (
            <div className="no-print ml-auto flex gap-2">
              <Button size="sm" asChild>
                <a href={`/analytics/export?${csv}`} download>
                  <Download aria-hidden /> CSV
                </a>
              </Button>
              <PrintButton />
            </div>
          )}
        </div>
      )}
    </div>
  )
}

/** Operaciones fuera de los totales por falta de tasa o de fecha, y facturas sin período de servicio. */
export function ReportNotices({
  metrics,
  undated,
  basis,
  currency,
}: {
  metrics: PeriodMetrics
  undated: Analytics['undated']
  basis: Basis
  currency: string
}) {
  const { missing } = metrics[basis]
  return (
    <>
      {missing > 0 && (
        <Notice action={{ href: '/settings/currencies', label: 'Registrar tasa' }}>
          {missing === 1 ? '1 operación no tiene' : `${missing} operaciones no tienen`} tasa a {currency} en su fecha y
          {missing === 1 ? ' quedó' : ' quedaron'} fuera de los totales.
        </Notice>
      )}
      {basis === 'caja' && undated.length > 0 && (
        <Notice action={{ href: '/payments', label: 'Ver cobros' }}>
          Hay cobros importados sin fecha (
          {undated.map((u) => `${u.count} por ${formatMoney(u.amount, u.currency)}`).join(', ')}
          ): saldan sus facturas, pero no se sabe en qué período entró el dinero y no cuentan en la caja.
        </Notice>
      )}
      {basis === 'servicio' && metrics.no_period > 0 && (
        <Notice>
          {metrics.no_period === 1
            ? '1 factura no tiene período de servicio y cuenta'
            : `${metrics.no_period} facturas no tienen período de servicio y cuentan`}{' '}
          por su fecha de emisión.
        </Notice>
      )}
    </>
  )
}

export function Notice({ children, action }: { children: React.ReactNode; action?: { href: string; label: string } }) {
  return (
    <div
      role="status"
      className="flex flex-wrap items-center gap-3 rounded-[12px] border border-expense/30 bg-expense-soft px-4 py-3 text-[13px] text-expense"
    >
      <TriangleAlert className="size-4 shrink-0" aria-hidden />
      <span className="flex-1 basis-60">{children}</span>
      {action && (
        <Button size="sm" className="no-print" asChild>
          <Link href={action.href}>{action.label}</Link>
        </Button>
      )}
    </div>
  )
}

/** Variación frente al período comparado. En gastos, subir es lo que se marca en ámbar. */
export function Delta({
  current,
  previous,
  currency,
  inverse,
  brief,
}: {
  current: string | null
  previous: string | undefined
  currency: string
  inverse?: boolean
  /** Solo el porcentaje: sin base para calcularlo queda un guion, nunca un 0 % inventado. */
  brief?: boolean
}) {
  const pct = current === null ? null : change(current, previous)
  const versus = brief ? (
    <span className="truncate">
      vs. <span className="@max-[210px]:hidden">período </span>anterior
    </span>
  ) : (
    'vs. anterior'
  )
  if (pct === null && brief)
    return (
      <span className="inline-flex min-w-0 items-center gap-1">
        <span aria-hidden>—</span>
        <span className="sr-only">Sin variación</span>
        {versus}
      </span>
    )
  if (pct === null)
    return (
      <span>
        {previous !== undefined && Number(previous) < 0
          ? `Antes: ${formatMoney(previous, currency)}`
          : 'Sin datos comparables'}
      </span>
    )
  const good = pct === 0 ? null : pct > 0 !== !!inverse
  const Icon = pct < 0 ? ArrowDown : ArrowUp
  return (
    <span className="inline-flex min-w-0 items-center gap-1">
      <span
        className={cn(
          'num inline-flex items-center gap-0.5 font-medium whitespace-nowrap',
          good === null ? 'text-muted' : good ? 'text-success' : 'text-expense',
        )}
      >
        {pct !== 0 && <Icon className="size-3" aria-label={pct > 0 ? 'Sube' : 'Baja'} />}
        {Math.abs(pct).toLocaleString('en-US')} %
      </span>
      {versus}
    </span>
  )
}

/** Con qué se compara; nada si el tramo anterior no tiene operaciones en esa base. */
export function ComparedWith({ params: p, a }: { params: ReportParams; a: Analytics }) {
  const prev = a.compare?.[p.basis]
  if (!p.compare || !prev || prev.income_count + prev.expense_count === 0) return null
  return <p className="hidden text-xs text-subtle print:block">Comparado con {rangeText(p.compare)}.</p>
}

/** Las cuatro cifras de la base elegida, con su comparación. null = sin operaciones (distinto de cero). */
export function basisFigures(a: Analytics, basis: Basis) {
  const m = a.metrics[basis]
  const prev = a.compare?.[basis]
  const t = BASIS[basis]
  const any = m.income_count + m.expense_count > 0
  const had = !!prev && prev.income_count + prev.expense_count > 0
  return {
    income: {
      label: t.income,
      value: m.income_count ? m.income : null,
      previous: prev?.income_count ? prev.income : undefined,
    },
    expense: {
      label: t.expense,
      value: m.expense_count ? m.expense : null,
      previous: prev?.expense_count ? prev.expense : undefined,
    },
    result: { label: t.result, value: any ? m.result : null, previous: had ? prev.result : undefined },
    margin: {
      label:
        basis === 'caja'
          ? 'Flujo sobre lo cobrado'
          : basis === 'servicio'
            ? 'Margen de lo generado'
            : 'Margen de lo facturado',
      value: m.margin,
    },
  }
}
