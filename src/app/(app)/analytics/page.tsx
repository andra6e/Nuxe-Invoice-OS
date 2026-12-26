import { Building2, ChartLine, Contact, Package, ReceiptText } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { basisFigures, ComparedWith, Delta, ReportHeader, ReportNotices } from '@/components/analytics/report-parts'
import { BarList } from '@/components/charts/bar-list'
import { ChartPanel } from '@/components/charts/chart-panel'
import { ShareChart } from '@/components/charts/share-chart'
import { Sparkline } from '@/components/charts/sparkline'
import { TrendChart } from '@/components/charts/trend-chart'
import { Badge } from '@/components/ui/badge'
import { Amount } from '@/components/ui/amount'
import { EmptyState } from '@/components/ui/empty-state'
import { Meter } from '@/components/ui/meter'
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
  const services = a.services ?? []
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
            [f.income, detail({ tipo: t.incomeKind }), false, 'income', 'var(--chart-in)'],
            [f.expense, detail({ tipo: t.expenseKind }), true, 'expense', 'var(--chart-out)'],
            [f.result, null, false, 'net', 'var(--violet)'],
          ] as const
        ).map(([m, href, inverse, key, color], i) => (
          <div
            key={key}
            className="rise flex min-w-0 flex-col rounded-[16px] border border-border bg-surface px-4 py-3.5 sm:px-5 sm:py-4"
            style={{ ['--i' as string]: i }}
          >
            <dt className="text-xs text-muted">{m.label}</dt>
            <dd className="num mt-1 text-lg font-semibold tracking-tight sm:text-xl text-fg">
              {m.value === null ? (
                money(null)
              ) : href ? (
                <Link href={href} className="hover:underline">
                  <Amount value={m.value} currency={currency} />
                </Link>
              ) : (
                <Amount value={m.value} currency={currency} />
              )}
            </dd>
            <dd className="mt-0.5 text-xs text-muted">
              {m.value === null ? (
                'Sin operaciones en este período'
              ) : (
                <Delta current={m.value} previous={m.previous} currency={currency} inverse={inverse} />
              )}
            </dd>
            <dd className="mt-auto pt-2.5">
              <Sparkline key={months} values={a.series.map((s) => Number(s[key]))} color={color} />
            </dd>
          </div>
        ))}
        <div
          className="rise flex min-w-0 flex-col rounded-[16px] border border-border bg-surface px-4 py-3.5 sm:px-5 sm:py-4"
          style={{ ['--i' as string]: 3 }}
        >
          <dt className="text-xs text-muted">{f.margin.label}</dt>
          <dd className="num mt-1 text-lg font-semibold tracking-tight sm:text-xl text-fg">
            {f.margin.value === null ? '—' : `${f.margin.value} %`}
          </dd>
          <dd className="mt-0.5 text-xs text-muted">
            {basis !== 'caja' && a.metrics[basis].gross_margin !== null
              ? `Bruto, solo costos directos: ${a.metrics[basis].gross_margin} %`
              : `${t.result} ÷ ${t.income.toLowerCase()}`}
          </dd>
          <dd className="mt-auto pt-2.5">
            <Meter
              value={f.margin.value === null ? null : Number(f.margin.value) / 100}
              color="var(--violet)"
              className="my-[9px]"
            />
          </dd>
        </div>
      </dl>
      <ComparedWith params={p} a={a} />

      <Panel className="rise" style={{ ['--i' as string]: 4 }}>
        <PanelHeader icon={<ChartLine />} title="Evolución mensual" description={`${months} · ${t.by} · ${currency}`} />
        {hasSeries ? (
          <TrendChart points={a.series} currency={currency} labels={t} view="evolucion" />
        ) : (
          <EmptyState title="Sin operaciones en estos meses" className="border-t border-border" />
        )}
      </Panel>

      {a.businesses.length > 1 && (
        <ChartPanel
          view="negocios"
          icon={<Building2 />}
          title="Por negocio"
          description={`Cada negocio por separado · ${t.by}`}
          index={5}
          chart={
            <BarList
              mode="grouped"
              currency={currency}
              noun="negocios"
              rows={a.businesses.map((b) => ({
                key: b.id,
                label: b.name,
                value: money(b.result),
                note: b.margin === null ? undefined : `margen ${b.margin} %`,
                parts: [
                  { label: t.income, amount: b.income, fill: 'var(--chart-in)' },
                  { label: t.expense, amount: b.expense, fill: 'var(--chart-out)' },
                ],
              }))}
            />
          }
          table={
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
          }
        />
      )}

      <ChartPanel
        view="clientes"
        id="clientes"
        icon={<Contact />}
        title="Clientes y agencias"
        description={`${t.income} ${t.by}`}
        index={6}
        chart={
          a.clients.some((c) => Number(c.income) > 0) && f.income.value !== null ? (
            <ShareChart
              wide
              title={t.income}
              total={f.income.value}
              currency={currency}
              items={a.clients.map((c) => ({
                key: c.id,
                label: c.name,
                amount: c.income,
                share: c.share,
                href: `/analytics?${p.query({ cliente: c.id })}`,
                tag: c.client_type === 'agency' ? 'Agencia' : undefined,
                note: [
                  `${c.count} ${basis === 'caja' ? (c.count === 1 ? 'cobro' : 'cobros') : c.count === 1 ? 'factura' : 'facturas'}`,
                  Number(c.balance) > 0 && `debe ${money(c.balance)}`,
                ]
                  .filter(Boolean)
                  .join(' · '),
              }))}
            />
          ) : (
            <Empty>Sin clientes con operaciones en este período</Empty>
          )
        }
        table={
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
        }
      />

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-2">
        <ChartPanel
          view="gastos"
          icon={<ReceiptText />}
          title="Gastos por categoría"
          description={t.expense}
          index={7}
          chart={
            a.categories.some((c) => Number(c.amount) > 0) && f.expense.value !== null ? (
              <ShareChart
                palette="expense"
                others="Otras"
                title={t.expense}
                total={f.expense.value}
                currency={currency}
                items={a.categories.map((c) => ({
                  key: `${c.id}-${c.cost_type}`,
                  label: c.name,
                  amount: c.amount,
                  share: c.share,
                  href: detail({ tipo: t.expenseKind, categoria: c.id }),
                  note: c.cost_type === 'direct' ? 'Directo' : 'General',
                }))}
              />
            ) : (
              <Empty>Sin gastos en este período</Empty>
            )
          }
          table={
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
          }
        />

        {basis === 'caja' ? (
          <Panel className="rise" style={{ ['--i' as string]: 8 }}>
            <PanelHeader icon={<Package />} title="Servicios" />
            <Empty>Cambia la base a Servicio o Emisión para ver los servicios vendidos.</Empty>
          </Panel>
        ) : (
          <ChartPanel
            view="servicios"
            icon={<Package />}
            title="Servicios"
            description={t.income}
            index={8}
            chart={
              services.length > 0 ? (
                <BarList
                  currency={currency}
                  noun="servicios"
                  rows={services.map((s) => ({
                    key: `${s.name}-${s.unit}`,
                    label: s.name,
                    note: [quantity(s), s.share !== null && `${s.share} %`].filter(Boolean).join(' · '),
                    value: money(s.amount),
                    parts: [{ label: 'Importe', amount: s.amount, fill: 'var(--chart-in)' }],
                  }))}
                />
              ) : (
                <Empty>Sin servicios facturados en este período</Empty>
              )
            }
            table={
              <Table
                empty="Sin servicios facturados en este período"
                head={['Servicio', 'Cantidad', 'Importe', '% del total']}
                bar={3}
                rows={services.map((s) => ({
                  key: `${s.name}-${s.unit}`,
                  share: s.share,
                  cells: [s.name, quantity(s), money(s.amount), s.share === null ? '—' : `${s.share} %`],
                }))}
              />
            }
          />
        )}
      </div>
    </>
  )
}

const quantity = (s: NonNullable<Analytics['services']>[number]) =>
  `${Number(s.quantity).toLocaleString('en-US')}${s.unit ? ` ${SERVICE_UNIT_LABEL[s.unit].toLowerCase()}` : ''}`

const Empty = ({ children }: { children: React.ReactNode }) => (
  <p className="border-t border-border px-5 py-6 text-center text-[13px] text-muted">{children}</p>
)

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
  if (rows.length === 0) return <Empty>{empty}</Empty>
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
        <tbody className="rows-in divide-y divide-border">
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
