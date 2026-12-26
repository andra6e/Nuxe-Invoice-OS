import { Building2, CircleDollarSign, Landmark, Receipt, TrendingUp } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { ComparedWith, Notice, ReportHeader, ReportNotices } from '@/components/analytics/report-parts'
import { ExpenseBreakdown } from '@/components/dashboard/expense-breakdown'
import { FinancialFlow } from '@/components/dashboard/financial-flow'
import { KpiCard } from '@/components/dashboard/kpi-card'
import { RecentMovements } from '@/components/dashboard/recent-movements'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { Panel, PanelHeader } from '@/components/ui/panel'
import { BASIS } from '@/lib/analytics'
import { figures, ratio } from '@/lib/figures'
import { formatMoney } from '@/lib/format'
import { capitalize } from '@/lib/period'
import { can } from '@/lib/permissions'
import { getAnalytics, getGenerated, getTrend, listMovements } from '@/server/queries'
import { reportParams, type RawParams } from '@/server/report-params'
import { requireAppContext } from '@/server/session'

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

  const p = params
  const { basis, currency, period } = p
  // Generado se compara con el período anterior completo; lo que se mueve por fecha, hasta el mismo día.
  const toDate = { compare_from: period.previousToDate?.from ?? null, compare_to: period.previousToDate?.to ?? null }
  const full = { compare_from: period.previous?.from ?? null, compare_to: period.previous?.to ?? null }
  const service = basis === 'servicio'
  const [a, g, trend, movements] = await Promise.all([
    getAnalytics({ ...p.args, ...toDate }, ['metrics', 'open', 'categories']),
    getGenerated({ ...p.args, ...full, basis: 'service' }),
    // Todos los meses que da la base: el gráfico elige cuántos enseña.
    getTrend({ ...p.args, from: null }),
    listMovements({ organization_id: p.org.id, business_id: p.business?.id ?? null, currency, page_size: 10 }),
  ])

  const f = figures(a, g)
  const money = (v: string | null) => formatMoney(v, currency)
  const span = new URLSearchParams({ periodo: period.key })
  if (period.key === 'rango' && period.from && period.to) {
    span.set('desde', period.from)
    span.set('hasta', period.to)
  }
  const list = (path: string, extra: Record<string, string>) =>
    `${path}?${new URLSearchParams([...span, ...Object.entries(extra)])}`
  const detail = (extra: Record<string, string>) => `/analytics/detail?${p.query(extra)}`
  const { receivable } = a.open
  const labels = {
    servicio: { income: 'Ingresos generados', expense: 'Gastos devengados', result: 'Beneficio neto' },
    emision: { income: 'Ingresos facturados', expense: 'Gastos devengados', result: 'Facturado − gastos' },
    caja: { income: 'Ingresos cobrados', expense: 'Gastos pagados', result: 'Flujo neto' },
  }[basis]
  const expenseKind = BASIS[basis].expenseKind
  const months =
    period.from && period.to
      ? (Number(period.to.slice(0, 4)) - Number(period.from.slice(0, 4))) * 12 +
        (Number(period.to.slice(5, 7)) - Number(period.from.slice(5, 7))) +
        1
      : null
  // Una categoría con costos directos y generales sale dos veces: se dice cuál es cuál.
  const repeated = (id: string) => a.categories.filter((c) => c.id === id).length > 1

  return (
    <div className="@container space-y-4">
      <div className="rise">
        <ReportHeader
          params={p}
          basis={basis}
          pathname="/overview"
          extra={
            Number(receivable.amount) > 0 && (
              <Link href="/analytics/receivables" className="num whitespace-nowrap text-fg hover:underline">
                {money(receivable.amount)} por cobrar
                {receivable.overdue_count > 0 && (
                  <span className="text-expense"> · {money(receivable.overdue)} vencido</span>
                )}
              </Link>
            )
          }
        />
      </div>
      <ReportNotices metrics={a.metrics} undated={a.undated} basis={basis} currency={currency} />
      {service && g.missing > a.metrics.servicio.missing && (
        <Notice action={{ href: '/settings/currencies', label: 'Registrar tasa' }}>
          Hay facturas sin enviar sin tasa a {currency}: quedaron fuera de lo generado.
        </Notice>
      )}

      <div className="grid grid-cols-2 gap-3 md:gap-4 @4xl:grid-cols-4">
        <KpiCard
          title="Generado"
          icon={CircleDollarSign}
          tint="var(--accent)"
          currency={currency}
          value={f.generated.value}
          // Lleno = igual o más que el período anterior.
          meter={ratio(f.generated.value, f.generated.previous)}
          previous={f.generated.previous}
          href={list('/invoices', { fecha: 'servicio' })}
          index={1}
        />
        <KpiCard
          title="Gastos"
          icon={Receipt}
          tint="var(--expense)"
          currency={currency}
          value={f.accrued.value}
          meter={ratio(f.accrued.value, f.accrued.previous)}
          previous={f.accrued.previous}
          inverse
          href={detail({ tipo: 'accrued', base: 'servicio' })}
          index={2}
        />
        <KpiCard
          title="Beneficio neto"
          icon={TrendingUp}
          tint="var(--violet)"
          currency={currency}
          value={f.profit.value}
          // Qué parte de lo generado queda.
          meter={ratio(f.profit.value, f.generated.value)}
          previous={f.profit.previous}
          href={list('/analytics/financial', { moneda: currency })}
          index={3}
        />
        <KpiCard
          title="Flujo neto"
          icon={Landmark}
          tint="var(--blue)"
          currency={currency}
          value={f.cash.value}
          // Qué parte de lo cobrado queda.
          meter={ratio(f.cash.value, f.collected.value)}
          previous={f.cash.previous}
          href={list('/movements', {})}
          index={4}
        />
      </div>
      <ComparedWith params={p} a={a} />

      <div className="grid grid-cols-1 gap-4 @4xl:grid-cols-[minmax(0,1.86fr)_minmax(0,1fr)]">
        <FinancialFlow
          points={trend}
          currency={currency}
          labels={labels}
          months={months}
          href={`/analytics?${p.query()}`}
          className={CHART_ROW}
        />
        <ExpenseBreakdown
          items={a.categories.map((c) => ({
            key: `${c.id}-${c.cost_type}`,
            label: repeated(c.id) ? `${c.name} (${c.cost_type === 'direct' ? 'directo' : 'general'})` : c.name,
            amount: c.amount,
            share: c.share,
            href: detail({ tipo: expenseKind, categoria: c.id }),
          }))}
          total={a.metrics[basis].expense}
          label={labels.expense}
          period={capitalize(period.label)}
          currency={currency}
          href={detail({ tipo: expenseKind })}
          canAdd={businesses.some((b) => b.active && can(b.permissions, 'expenses.write'))}
          className={CHART_ROW}
        />
      </div>

      {movements && (
        <RecentMovements
          initial={movements}
          businesses={p.readable}
          businessId={p.business?.id ?? null}
          currency={currency}
        />
      )}
    </div>
  )
}

/** Los dos gráficos miden lo mismo: casi la mitad del alto de la ventana, sin quedar ni pequeños ni enormes. */
const CHART_ROW = 'rise flex min-w-0 flex-col min-h-[clamp(390px,49dvh,600px)]'
