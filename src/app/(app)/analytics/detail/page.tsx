import { ChartColumn, ListTree } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Notice, ReportHeader } from '@/components/analytics/report-parts'
import { ChartPanel } from '@/components/charts/chart-panel'
import { Columns, type Column } from '@/components/charts/columns'
import { Badge } from '@/components/ui/badge'
import { EmptyState } from '@/components/ui/empty-state'
import { Pagination } from '@/components/ui/pagination'
import { Panel, PanelHeader } from '@/components/ui/panel'
import { BASIS, BUCKET_LABEL, isRowKind, KIND_LABEL, rowHref, type RowKind } from '@/lib/analytics'
import { monthLabel } from '@/lib/chart'
import { formatDate, formatMoney, formatRate } from '@/lib/format'
import { getAnalytics, getReportRows } from '@/server/queries'
import { first, isUuid, reportParams, type RawParams, type ReportParams } from '@/server/report-params'

export const metadata: Metadata = { title: 'Detalle del reporte' }

export default async function DetailPage({ searchParams }: { searchParams: Promise<RawParams> }) {
  const raw = await searchParams
  const p = await reportParams(raw, 'anio')
  if (!p) notFound()
  const wanted = first(raw.tipo)
  const kind = isRowKind(wanted) ? wanted : BASIS[p.basis].incomeKind
  const category = isUuid(first(raw.categoria)) ? first(raw.categoria)! : null
  const page = Math.max(1, Math.trunc(Number(first(raw.pagina))) || 1)
  // La serie mensual no se parte por categoría: con una elegida solo queda la lista.
  const [r, overview] = await Promise.all([
    getReportRows({ ...p.args, kind, category_id: category, page }),
    category ? null : chartFor(p, kind),
  ])
  if (!r) notFound()
  const balance = kind === 'receivable' || kind === 'payable'
  const filters = Object.fromEntries(new URLSearchParams(p.query({ tipo: kind, categoria: category })))

  return (
    <>
      <ReportHeader
        params={p}
        kind={kind}
        pathname="/analytics/detail"
        clientName={r.rows[0]?.client ?? undefined}
        csv={p.query({ tipo: kind, categoria: category })}
      />
      {r.missing > 0 && (
        <Notice action={{ href: '/settings/currencies', label: 'Registrar tasa' }}>
          {r.missing === 1 ? '1 fila no tiene' : `${r.missing} filas no tienen`} tasa a {r.currency} en su fecha: salen
          aquí, pero no suman en el total convertido.
        </Notice>
      )}
      {overview?.items.some((c) => Number(c.amount) > 0) && (
        <ChartPanel
          view="detalle"
          icon={<ChartColumn />}
          title={overview.title}
          description={KIND_LABEL[kind]}
          chart={<Columns items={overview.items} currency={r.currency} fill={overview.fill} />}
          table={
            <table className="w-full border-t border-border text-left text-[13px]">
              <thead className="sr-only">
                <tr>
                  <th scope="col">{overview.title}</th>
                  <th scope="col">En {r.currency}</th>
                </tr>
              </thead>
              <tbody className="rows-in divide-y divide-border">
                {overview.items.map((c) => (
                  <tr key={c.key}>
                    <th scope="row" className="px-5 py-2 font-normal text-fg">
                      {c.title}
                      {c.note && <span className="text-xs text-muted"> · {c.note}</span>}
                    </th>
                    <td className="num px-5 py-2 text-right text-fg">{formatMoney(c.amount, r.currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          }
        />
      )}
      <Panel className="rise" style={{ ['--i' as string]: 1 }}>
        <PanelHeader
          icon={<ListTree />}
          title={KIND_LABEL[kind]}
          description={
            <>
              {balance && `Saldos al ${formatDate(r.at)} · `}
              {category && (
                <>
                  Categoría: {r.rows[0]?.category ?? 'elegida'}{' '}
                  <Link
                    className="no-print text-accent hover:underline"
                    href={`/analytics/detail?${p.query({ tipo: kind })}`}
                  >
                    (ver todas)
                  </Link>
                  {' · '}
                </>
              )}
              {r.by_currency.map((c) => `${formatMoney(c.amount, c.currency)} ${c.currency}`).join(' · ')}
            </>
          }
          actions={
            <p className="text-right">
              <span className="num block text-[17px] font-semibold text-fg">
                {formatMoney(r.converted, r.currency)}
              </span>
              <span className="text-xs text-muted">Total en {r.currency}</span>
            </p>
          }
        />
        {r.rows.length === 0 ? (
          <EmptyState title="Sin operaciones con estos filtros" className="border-t border-border" />
        ) : (
          <div className="overflow-x-auto border-t border-border">
            <table className="w-full min-w-[820px] text-left text-[13px]">
              <thead className="text-xs text-subtle">
                <tr className="border-b border-border">
                  <th scope="col" className="px-5 py-2.5 font-medium">
                    Fecha
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-medium">
                    Referencia
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-medium">
                    Cliente o categoría
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-medium">
                    Negocio
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right font-medium">
                    {balance ? 'Saldo' : 'Importe'}
                  </th>
                  <th scope="col" className="px-5 py-2.5 text-right font-medium">
                    En {r.currency}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {r.rows.map((o, i) => (
                  <tr key={`${o.source_id}-${o.date}-${i}`}>
                    <td className="num px-5 py-2.5 whitespace-nowrap text-muted">
                      {formatDate(o.date)}
                      {o.due_date && <span className="block text-xs text-subtle">Vence {formatDate(o.due_date)}</span>}
                    </td>
                    <th scope="row" className="max-w-[260px] px-3 py-2.5 font-normal">
                      <Link href={rowHref(kind, o.source_id)} className="block truncate text-fg hover:underline">
                        {o.ref ?? (kind === 'receivable' ? 'Factura sin enviar' : 'Sin referencia')}
                      </Link>
                      {o.no_period && <Badge tone="warning">Sin período: por emisión</Badge>}
                    </th>
                    <td className="max-w-[200px] truncate px-3 py-2.5 text-muted">
                      {[o.category, o.client].filter(Boolean).join(' · ') || '—'}
                    </td>
                    <td className="px-3 py-2.5 text-muted">{o.business}</td>
                    <td className="num px-3 py-2.5 text-right text-fg">
                      {formatMoney(o.amount, o.currency)}{' '}
                      <span className="font-mono text-xs text-subtle">{o.currency}</span>
                    </td>
                    <td className="num px-5 py-2.5 text-right text-fg">
                      {o.converted === null ? (
                        <Badge tone="warning">Sin tasa</Badge>
                      ) : (
                        formatMoney(o.converted, r.currency)
                      )}
                      {o.rate && (
                        <span className="block text-xs text-subtle">
                          a {formatRate(o.rate)} · {formatDate(o.rate_date)}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination
          pathname="/analytics/detail"
          params={filters}
          page={r.page}
          pageSize={r.page_size}
          total={r.total}
          sizes={[]}
          noun={['operación', 'operaciones']}
        />
      </Panel>
    </>
  )
}

/** Lo listado, por mes; los saldos abiertos, por antigüedad. Mismos filtros que la lista. */
async function chartFor(p: ReportParams, kind: RowKind): Promise<{ title: string; fill: string; items: Column[] }> {
  if (kind === 'receivable' || kind === 'payable') {
    const { open } = await getAnalytics(p.args, ['open'])
    return {
      title: 'Por antigüedad',
      fill: kind === 'receivable' ? 'var(--chart-in)' : 'var(--chart-out)',
      items: open[kind].buckets.map((b) => ({
        key: b.bucket,
        label: BUCKET_LABEL[b.bucket] ?? b.bucket,
        title: BUCKET_LABEL[b.bucket] ?? b.bucket,
        amount: b.amount,
        note: b.count ? `${b.count} ${b.count === 1 ? 'documento' : 'documentos'}` : undefined,
      })),
    }
  }
  const income = kind === 'service' || kind === 'issue' || kind === 'cash_in'
  const basis = { service: 'service', accrued: 'service', issue: 'issue', cash_in: 'cash', cash_out: 'cash' }[kind]
  const { series } = await getAnalytics({ ...p.args, basis }, ['series'])
  return {
    title: 'Por mes',
    fill: income ? 'var(--chart-in)' : 'var(--chart-out)',
    items: series.map((s) => ({
      key: s.month,
      label: monthLabel(s.month, false),
      title: monthLabel(s.month),
      amount: income ? s.income : s.expense,
      href: `/analytics/detail?${p.query({ tipo: kind, periodo: s.month, desde: null, hasta: null })}`,
    })),
  }
}
