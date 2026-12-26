import { ListTree } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Notice, ReportHeader } from '@/components/analytics/report-parts'
import { Badge } from '@/components/ui/badge'
import { EmptyState } from '@/components/ui/empty-state'
import { Pagination } from '@/components/ui/pagination'
import { Panel, PanelHeader } from '@/components/ui/panel'
import { BASIS, isRowKind, KIND_LABEL, rowHref } from '@/lib/analytics'
import { formatDate, formatMoney, formatRate } from '@/lib/format'
import { getReportRows } from '@/server/queries'
import { first, isUuid, reportParams, type RawParams } from '@/server/report-params'

export const metadata: Metadata = { title: 'Detalle del reporte' }

export default async function DetailPage({ searchParams }: { searchParams: Promise<RawParams> }) {
  const raw = await searchParams
  const p = await reportParams(raw, 'anio')
  if (!p) notFound()
  const wanted = first(raw.tipo)
  const kind = isRowKind(wanted) ? wanted : BASIS[p.basis].incomeKind
  const category = isUuid(first(raw.categoria)) ? first(raw.categoria)! : null
  const page = Math.max(1, Math.trunc(Number(first(raw.pagina))) || 1)
  const r = await getReportRows({ ...p.args, kind, category_id: category, page })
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
      <Panel>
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
