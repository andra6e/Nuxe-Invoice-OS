import { Building2, ChartLine, Contact, Package, ReceiptText } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { basisFigures, ComparedWith, Delta, ReportHeader, ReportNotices } from '@/components/analytics/report-parts'
import { ExpenseDonut, type Slice } from '@/components/charts/expense-donut'
import { TrendChart } from '@/components/charts/trend-chart'
import { Badge } from '@/components/ui/badge'
import { EmptyState } from '@/components/ui/empty-state'
import { Panel, PanelHeader } from '@/components/ui/panel'
import { BASIS } from '@/lib/analytics'
import { SERVICE_UNIT_LABEL } from '@/lib/catalog'
import { monthLabel } from '@/lib/chart'
import { formatMoney } from '@/lib/format'
import { getAnalytics } from '@/server/queries'
import { reportParams, type RawParams } from '@/server/report-params'
import type { Analytics } from '@/server/types'

export const metadata: Metadata = { title: 'Reportes' }

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<RawParams> }) {
  const p = await reportParams(await searchParams, 'anio')
  if (!p) notFound()
  const { basis, currency } = p
  const a = await getAnalytics(p.args, ['metrics', 'series', 'categories', 'businesses', 'clients', 'services'])
  const t = BASIS[basis]
  const f = basisFigures(a, basis)
  const money = (v: string | null) => formatMoney(v, currency)
  const detail = (extra: Record<string, string | null>) => `/analytics/detail?${p.query(extra)}`
  const hasSeries = a.series.some((s) => s.count > 0)
  const months = `${monthLabel(a.series[0]!.month)} – ${monthLabel(a.series.at(-1)!.month)}`

  return (
    <>
      <ReportHeader
        params={p}
        basis={basis}
        pathname="/analytics"
        clientName={a.clients.find((c) => c.id === p.clientId)?.name}
        csv={p.query({ informe: 'resumen' })}
      />
      <ReportNotices metrics={a.metrics} undated={a.undated} basis={basis} currency={currency} />

      <dl className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {(
          [
            [f.income, detail({ tipo: t.incomeKind }), false],
            [f.expense, detail({ tipo: t.expenseKind }), true],
            [f.result, null, false],
          ] as const
        ).map(([m, href, inverse]) => (
          <div
            key={m.label}
            className="min-w-0 rounded-[16px] border border-border bg-surface px-4 py-3.5 sm:px-5 sm:py-4"
          >
            <dt className="text-xs text-muted">{m.label}</dt>
            <dd className="num mt-1 text-lg font-semibold tracking-tight sm:text-xl text-fg">
              {href && m.value !== null ? (
                <Link href={href} className="hover:underline">
                  {money(m.value)}
                </Link>
              ) : (
                money(m.value)
              )}
            </dd>
            <dd className="mt-0.5 text-xs text-muted">
              {m.value === null ? (
                'Sin operaciones en este período'
              ) : (
                <Delta current={m.value} previous={m.previous} currency={currency} inverse={inverse} />
              )}
            </dd>
          </div>
        ))}
        <div className="min-w-0 rounded-[16px] border border-border bg-surface px-4 py-3.5 sm:px-5 sm:py-4">
          <dt className="text-xs text-muted">{f.margin.label}</dt>
          <dd className="num mt-1 text-lg font-semibold tracking-tight sm:text-xl text-fg">
            {f.margin.value === null ? '—' : `${f.margin.value} %`}
          </dd>
          <dd className="mt-0.5 text-xs text-muted">
            {basis !== 'caja' && a.metrics[basis].gross_margin !== null
              ? `Bruto, solo costos directos: ${a.metrics[basis].gross_margin} %`
              : `${t.result} ÷ ${t.income.toLowerCase()}`}
          </dd>
        </div>
      </dl>
      <ComparedWith params={p} a={a} />

      <Panel>
        <PanelHeader icon={<ChartLine />} title="Evolución mensual" description={`${months} · ${t.by} · ${currency}`} />
        {hasSeries ? (
          <TrendChart points={a.series} currency={currency} labels={t} />
        ) : (
          <EmptyState title="Sin operaciones en estos meses" className="border-t border-border" />
        )}
      </Panel>

      {a.businesses.length > 1 && (
        <Panel>
          <PanelHeader icon={<Building2 />} title="Por negocio" description={`Cada negocio por separado · ${t.by}`} />
          <Table
            head={['Negocio', t.income, t.expense, t.result, f.margin.label]}
            rows={a.businesses.map((b) => ({
              key: b.id,
              cells: [
                <span key="n" className="flex items-center gap-2">
                  <span aria-hidden className="size-2.5 rounded-full" style={{ background: b.accent }} />
                  {b.name}
                </span>,
                money(b.income),
                money(b.expense),
                money(b.result),
                b.margin === null ? '—' : `${b.margin} %`,
              ],
            }))}
          />
        </Panel>
      )}

      <Panel id="clientes" className="scroll-mt-20">
        <PanelHeader icon={<Contact />} title="Clientes y agencias" description="Los gastos generales no se reparten" />
        <Table
          empty="Sin clientes con operaciones en este período"
          head={[
            'Cliente',
            t.income,
            '% del total',
            basis === 'caja' ? 'Cobros' : 'Facturas',
            'Gastos asignados',
            'Resultado',
            'Saldo por cobrar',
          ]}
          bar={2}
          rows={a.clients.map((c) => ({
            key: c.id,
            share: c.share,
            cells: [
              <span key="n" className="flex items-center gap-2">
                <Link href={`/analytics?${p.query({ cliente: c.id })}`} className="truncate hover:underline">
                  {c.name}
                </Link>
                {c.client_type === 'agency' && <Badge>Agencia</Badge>}
              </span>,
              money(c.income),
              c.share === null ? '—' : `${c.share} %`,
              c.count,
              money(c.direct_expense),
              money(c.result),
              money(c.balance),
            ],
          }))}
        />
      </Panel>

      <div className="grid items-start grid-cols-1 gap-4 xl:grid-cols-2">
        <Panel>
          <PanelHeader icon={<ReceiptText />} title="Gastos por categoría" description={t.expense} />
          {a.categories.length > 1 && f.expense.value !== null && (
            <ExpenseDonut
              slices={expenseSlices(a.categories)}
              total={f.expense.value}
              currency={currency}
              legend={false}
            />
          )}
          <Table
            empty="Sin gastos en este período"
            head={['Categoría', 'Importe', '% del total']}
            bar={2}
            tint="var(--chart-out)"
            rows={a.categories.map((c) => ({
              key: `${c.id}-${c.cost_type}`,
              share: c.share,
              cells: [
                <span key="n" className="flex items-center gap-2">
                  <Link href={detail({ tipo: t.expenseKind, categoria: c.id })} className="truncate hover:underline">
                    {c.name}
                  </Link>
                  <span className="text-xs text-subtle">{c.cost_type === 'direct' ? 'Directo' : 'General'}</span>
                </span>,
                money(c.amount),
                c.share === null ? '—' : `${c.share} %`,
              ],
            }))}
          />
        </Panel>

        <Panel>
          <PanelHeader icon={<Package />} title="Servicios" />
          {basis === 'caja' ? (
            <p className="border-t border-border px-5 py-6 text-center text-[13px] text-muted">
              Cambia la base a Servicio o Emisión para ver los servicios vendidos.
            </p>
          ) : (
            <Table
              empty="Sin servicios facturados en este período"
              head={['Servicio', 'Cantidad', 'Importe', '% del total']}
              bar={3}
              rows={(a.services ?? []).map((s) => ({
                key: `${s.name}-${s.unit}`,
                share: s.share,
                cells: [
                  s.name,
                  `${Number(s.quantity).toLocaleString('en-US')}${s.unit ? ` ${SERVICE_UNIT_LABEL[s.unit].toLowerCase()}` : ''}`,
                  money(s.amount),
                  s.share === null ? '—' : `${s.share} %`,
                ],
              }))}
            />
          )}
        </Panel>
      </div>
    </>
  )
}

/** Las cinco categorías mayores y el resto junto; la tabla de debajo las lista todas. */
function expenseSlices(categories: Analytics['categories']): Slice[] {
  const parts = categories.filter((c) => Number(c.amount) > 0)
  const rest = parts.slice(5)
  const sum = (key: 'amount' | 'share') =>
    rest.reduce((n, c) => n + Number(c[key] ?? 0), 0).toFixed(key === 'amount' ? 2 : 1)
  return [
    ...parts.slice(0, 5).map((c) => ({
      key: `${c.id}-${c.cost_type}`,
      label: c.name,
      amount: c.amount,
      share: c.share,
    })),
    ...(rest.length > 0 ? [{ key: 'otras', label: 'Otras', amount: sum('amount'), share: sum('share') }] : []),
  ]
}

/** Tabla de reporte: primera columna descriptiva, el resto cifras. `bar` es la columna que lleva la barra de proporción. */
function Table({
  head,
  rows,
  empty,
  bar,
  tint = 'var(--chart-in)',
}: {
  head: string[]
  rows: { key: string; cells: React.ReactNode[]; share?: string | null }[]
  empty?: string
  bar?: number
  tint?: string
}) {
  if (rows.length === 0)
    return <p className="border-t border-border px-5 py-6 text-center text-[13px] text-muted">{empty}</p>
  return (
    // En el teléfono se desplaza de lado: también con el teclado.
    <div className="overflow-x-auto border-t border-border" tabIndex={0} role="region" aria-label={`Tabla: ${head[0]}`}>
      <table className="w-full text-left text-[13px]" style={{ minWidth: head.length * 104 }}>
        <thead className="text-xs text-subtle">
          <tr className="border-b border-border">
            {head.map((h, i) => (
              <th
                key={h}
                scope="col"
                className={i ? 'px-3 py-2.5 text-right font-medium last:pr-5' : 'px-5 py-2.5 font-medium'}
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((r) => (
            <tr key={r.key}>
              {r.cells.map((c, i) =>
                i === 0 ? (
                  <th key={i} scope="row" className="max-w-[260px] px-5 py-2.5 font-normal text-fg">
                    {c}
                  </th>
                ) : (
                  <td key={i} className="num px-3 py-2.5 text-right text-fg last:pr-5">
                    {c}
                    {i === bar && (
                      <span
                        aria-hidden
                        className="mt-1 ml-auto block h-1 w-20 overflow-hidden rounded-full bg-surface-3"
                      >
                        <span
                          className="block h-full rounded-full"
                          style={{ width: `${Math.max(0, Math.min(100, Number(r.share ?? 0)))}%`, background: tint }}
                        />
                      </span>
                    )}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
