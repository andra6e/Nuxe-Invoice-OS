import {
  Building2,
  ChartLine,
  ChartPie,
  CircleDollarSign,
  History,
  Landmark,
  Percent,
  ReceiptText,
  Wallet,
} from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { basisFigures, ComparedWith, Delta, ReportHeader, ReportNotices } from '@/components/analytics/report-parts'
import { ExpenseDonut, type Slice } from '@/components/charts/expense-donut'
import { IncomeDonut, type IncomeSlice } from '@/components/charts/income-donut'
import { TrendChart } from '@/components/charts/trend-chart'
import { BreakdownPanelEmpty, FlowPanelEmpty } from '@/components/dashboard/empty-charts'
import { KpiCard } from '@/components/dashboard/kpi-card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { Metric } from '@/components/ui/metric'
import { Panel, PanelHeader } from '@/components/ui/panel'
import { BASIS, rowHref } from '@/lib/analytics'
import { formatDate, formatMoney } from '@/lib/format'
import { cn } from '@/lib/utils'
import { getAnalytics, getGenerated } from '@/server/queries'
import { reportParams, type RawParams, type ReportParams } from '@/server/report-params'
import { requireAppContext } from '@/server/session'
import type { Analytics, Generated } from '@/server/types'

export const metadata: Metadata = { title: 'Resumen' }

export default async function OverviewPage({ searchParams }: { searchParams: Promise<RawParams> }) {
  const { org, businesses } = await requireAppContext()
  const isOwner = org.role === 'owner'

  if (businesses.length === 0) {
    return (
      <Panel>
        <EmptyState
          icon={<Building2 />}
          title={isOwner ? 'Empieza creando tus negocios' : 'Aún no tienes negocios asignados'}
          description={
            isOwner
              ? 'Cada negocio tiene su prefijo de facturas, su moneda base y sus métodos de pago. Por ejemplo, Nuxe Productions y Estrategia de Contenido.'
              : 'Pide al propietario que te dé acceso a un negocio. En cuanto lo haga, lo verás aquí.'
          }
          action={
            isOwner && (
              <Button variant="primary" asChild>
                <Link href="/businesses?nuevo=1">Crear el primer negocio</Link>
              </Button>
            )
          }
        />
      </Panel>
    )
  }

  const params = await reportParams(await searchParams)
  if (!params) {
    return (
      <div className="space-y-4">
        <Panel>
          <PanelHeader icon={<Building2 />} title="Tus negocios" description="Tu rol no incluye cifras financieras" />
          <ul className="grid gap-3 px-5 pb-5 sm:grid-cols-2">
            {businesses.map((b) => (
              <li
                key={b.id}
                className="flex items-center gap-3 rounded-xl border border-border bg-surface-2/50 px-4 py-3"
              >
                <span aria-hidden className="size-2.5 rounded-full" style={{ background: b.accent }} />
                <span className="font-medium">{b.name}</span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    )
  }

  const [a, g] = await Promise.all([
    getAnalytics(params.args, ['metrics', 'series', 'categories', 'open', 'recent']),
    getGenerated(params.args),
  ])

  return (
    <div className="space-y-4">
      <Dashboard params={params} a={a} g={g} />
    </div>
  )
}

function Dashboard({ params: p, a, g }: { params: ReportParams; a: Analytics; g: Generated }) {
  const { basis, currency } = p
  const t = BASIS[basis]
  const f = basisFigures(a, basis)
  const money = (v: string | null) => formatMoney(v, currency)
  const detail = (tipo: string, extra: Record<string, string | null> = {}) =>
    `/analytics/detail?${p.query({ tipo, ...extra })}`
  const none = 'Sin operaciones'
  const generatedTitle = p.period.key === 'mes' ? 'Generado este mes' : 'Generado'
  const drafts = Number(g.drafts) > 0
  // El medidor compara la cifra con el período anterior: lleno = igual o mayor.
  const ratio = (value: string | null, previous?: string) =>
    value !== null && Number(previous) > 0 ? Number(value) / Number(previous) : null
  const { receivable, payable } = a.open
  const missingOpen = (n: number) => (n ? ` · ${n} sin tasa` : '')

  // Las otras bases siempre a la vista y siempre con su nombre: nunca se suman con las tarjetas de arriba.
  const others = {
    servicio: { label: `${BASIS.servicio.income} (período de servicio)`, value: money(a.metrics.servicio.income) },
    emision: { label: 'Facturado (emisión)', value: money(a.metrics.emision.income) },
    caja: { label: 'Cobrado (caja)', value: money(a.metrics.caja.income) },
    flujo: { label: 'Flujo de caja neto', value: money(a.metrics.caja.result) },
    beneficio: { label: 'Beneficio estimado (servicio)', value: money(a.metrics.servicio.result) },
  }
  const strip = {
    servicio: [others.emision, others.caja, others.flujo],
    emision: [others.servicio, others.caja, others.flujo],
    caja: [others.servicio, others.emision, others.beneficio],
  }[basis]

  return (
    <>
      <ReportHeader params={p} basis={basis} pathname="/overview" />
      <ReportNotices metrics={a.metrics} undated={a.undated} basis={basis} currency={currency} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {/* Emitido y borradores siempre se distinguen: un borrador todavía no es una factura. */}
        <KpiCard
          className="sm:col-span-2 xl:col-span-1"
          title={generatedTitle}
          icon={CircleDollarSign}
          tint="var(--success)"
          value={g.count ? money(g.total) : null}
          meter={g.count ? ratio(g.total, g.previous ?? undefined) : null}
          caption={
            !g.count
              ? none
              : drafts
                ? `${money(g.drafts)} en borrador`
                : `${g.count} ${g.count === 1 ? 'factura' : 'facturas'}`
          }
        />
        <KpiCard
          title={f.income.label}
          icon={Wallet}
          tint="var(--accent)"
          value={f.income.value && money(f.income.value)}
          meter={ratio(f.income.value, f.income.previous)}
          caption={
            f.income.value === null ? (
              none
            ) : (
              <Delta current={f.income.value} previous={f.income.previous} currency={currency} />
            )
          }
          href={detail(t.incomeKind)}
        />
        <KpiCard
          title={f.expense.label}
          icon={ReceiptText}
          tint="var(--expense)"
          value={f.expense.value && money(f.expense.value)}
          meter={ratio(f.expense.value, f.expense.previous)}
          caption={
            f.expense.value === null ? (
              none
            ) : (
              <Delta current={f.expense.value} previous={f.expense.previous} currency={currency} inverse />
            )
          }
          href={detail(t.expenseKind)}
        />
        <KpiCard
          title={f.result.label}
          icon={Landmark}
          tint="var(--violet)"
          value={f.result.value && money(f.result.value)}
          meter={ratio(f.result.value, f.result.previous)}
          caption={
            f.result.value === null ? (
              none
            ) : (
              <Delta current={f.result.value} previous={f.result.previous} currency={currency} />
            )
          }
          href={`/analytics?${p.query()}`}
        />
        <KpiCard
          title={f.margin.label}
          icon={Percent}
          tint="var(--blue)"
          value={f.margin.value === null ? null : `${f.margin.value} %`}
          meter={f.margin.value === null ? null : Number(f.margin.value) / 100}
          caption={
            f.margin.value === null ? 'Sin ingresos con qué calcularlo' : `${t.result} ÷ ${t.income.toLowerCase()}`
          }
          href={`/analytics?${p.query()}`}
        />
      </div>
      <ComparedWith params={p} a={a} />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(380px,460px)_minmax(0,1fr)]">
        <Panel className="flex flex-col">
          <PanelHeader icon={<ChartPie />} title={`${generatedTitle} por cliente`} />
          {Number(g.total) > 0 ? (
            <IncomeDonut slices={toIncome(g.clients)} total={g.total} currency={currency} />
          ) : (
            <EmptyState title="Todavía no hay facturas en este período" className="flex-1 border-t border-border" />
          )}
        </Panel>
        {a.series.some((s) => s.count > 0) ? (
          <Panel>
            <PanelHeader
              icon={<ChartLine />}
              title="Evolución mensual"
              actions={
                <Button size="sm" asChild>
                  <Link href={`/analytics?${p.query()}`}>Ver analítica</Link>
                </Button>
              }
            />
            <TrendChart points={a.series} currency={currency} labels={t} height={300} />
          </Panel>
        ) : (
          <FlowPanelEmpty description={`${t.income} y ${t.expense.toLowerCase()} · ${currency}`} />
        )}
      </div>

      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {strip.map((m) => (
          <Metric key={m.label} label={m.label} value={m.value} />
        ))}
        <Metric
          label={`Por cobrar al ${formatDate(a.at)}`}
          value={money(receivable.amount)}
          hint={`${receivable.count} ${receivable.count === 1 ? 'factura' : 'facturas'}${receivable.overdue_count ? ` · ${money(receivable.overdue)} vencido` : ''}${missingOpen(receivable.missing)}`}
        />
        <Metric
          label={`Gastos por pagar al ${formatDate(a.at)}`}
          value={money(payable.amount)}
          hint={`${payable.count} ${payable.count === 1 ? 'gasto' : 'gastos'}${payable.overdue_count ? ` · ${money(payable.overdue)} vencido` : ''}${missingOpen(payable.missing)}`}
        />
      </dl>

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(320px,400px)]">
        <Recent rows={a.recent} businesses={p.readable} />
        {a.categories.some((c) => Number(c.amount) > 0) ? (
          <Panel className="flex flex-col">
            <PanelHeader icon={<ReceiptText />} title="Desglose de gastos" />
            <ExpenseDonut
              slices={toSlices(a.categories, (id) => detail(t.expenseKind, { categoria: id }))}
              total={a.metrics[basis].expense}
              currency={currency}
            />
          </Panel>
        ) : (
          <BreakdownPanelEmpty />
        )}
      </div>
    </>
  )
}

/** Los siete clientes mayores, cada uno con su color; el resto se junta en «Otros». */
function toIncome(clients: Generated['clients']): IncomeSlice[] {
  const used = clients.filter((c) => Number(c.amount) > 0)
  const cut = used.length > 7 ? 6 : 7 // «Otros» nunca es un solo cliente
  const top = used
    .slice(0, cut)
    .map((c) => ({ key: c.id, label: c.name, amount: c.amount, share: c.share, href: `/clients/${c.id}` }))
  const rest = used.slice(cut)
  if (rest.length === 0) return top
  const sum = (key: 'amount' | 'share', digits: number) =>
    rest.reduce((n, c) => n + Number(c[key] ?? 0), 0).toFixed(digits)
  return [...top, { key: 'otros', label: `Otros (${rest.length})`, amount: sum('amount', 2), share: sum('share', 1) }]
}

/** Las cinco categorías mayores; el resto se junta en «Otras». La proporción ya viene calculada de la base. */
function toSlices(categories: Analytics['categories'], href: (id: string) => string): Slice[] {
  const used = categories.filter((c) => Number(c.amount) > 0)
  const cut = used.length > 6 ? 5 : 6
  const top: Slice[] = used.slice(0, cut).map((c) => ({
    key: `${c.id}-${c.cost_type}`,
    label: used.some((o) => o !== c && o.name === c.name)
      ? `${c.name} (${c.cost_type === 'direct' ? 'directo' : 'general'})`
      : c.name,
    amount: c.amount,
    share: c.share,
    href: href(c.id),
  }))
  const rest = used.slice(cut)
  if (rest.length === 0) return top
  const sum = (key: 'amount' | 'share', digits: number) =>
    rest.reduce((n, c) => n + Number(c[key] ?? 0), 0).toFixed(digits)
  return [...top, { key: 'otras', label: `Otras (${rest.length})`, amount: sum('amount', 2), share: sum('share', 1) }]
}

function Recent({ rows, businesses }: { rows: Analytics['recent']; businesses: ReportParams['readable'] }) {
  return (
    <Panel>
      <PanelHeader icon={<History />} title="Movimientos recientes" />
      {rows.length === 0 ? (
        <EmptyState
          title="Sin movimientos"
          description="Aquí verás cobros y pagos de gastos en cuanto se registren."
          className="border-t border-border"
        />
      ) : (
        <ul className="divide-y divide-border border-t border-border">
          {rows.map((r, i) => {
            const isIn = r.kind === 'cash_in'
            return (
              <li key={`${r.source_id}-${i}`} className="flex items-center gap-3 px-5 py-2.5 text-[13px]">
                <span className="num hidden w-24 shrink-0 text-muted sm:block">{formatDate(r.date)}</span>
                <div className="min-w-0 flex-1">
                  <Link href={rowHref(r.kind, r.source_id)} className="block truncate text-fg hover:underline">
                    {isIn ? (r.client_name ?? r.ref ?? 'Cobro') : (r.ref ?? 'Gasto')}
                  </Link>
                  <p className="truncate text-xs text-muted">
                    <span className="num sm:hidden">{formatDate(r.date)} · </span>
                    {[
                      isIn ? r.client_name && r.ref : r.category_name,
                      businesses.find((b) => b.id === r.business_id)?.name,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </div>
                <Badge tone={isIn ? 'success' : 'neutral'}>{isIn ? 'Cobro' : 'Pago'}</Badge>
                <span className={cn('num w-32 text-right', isIn ? 'text-success' : 'text-fg')}>
                  {isIn ? '+' : '−'}
                  {formatMoney(r.amount, r.currency)}
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </Panel>
  )
}
