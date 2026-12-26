import { ArrowRight, Building2, ChartLine, CircleDollarSign, FileText, History, HandCoins, Wallet } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { ComparedWith, Delta, Notice, ReportHeader, ReportNotices } from '@/components/analytics/report-parts'
import { TrendChart } from '@/components/charts/trend-chart'
import { ClientBreakdown } from '@/components/dashboard/client-breakdown'
import { KpiCard } from '@/components/dashboard/kpi-card'
import { AmbientBackdrop } from '@/components/motion/ambient'
import { MovementTable } from '@/components/movements/movement-table'
import { Amount } from '@/components/ui/amount'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { Panel, PanelHeader } from '@/components/ui/panel'
import { formatDate, formatMoney } from '@/lib/format'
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
  const [a, g, chosen, byEnd, trend, movements] = await Promise.all([
    getAnalytics({ ...p.args, ...toDate }, ['metrics', 'open']),
    getGenerated({ ...p.args, ...full, basis: 'service' }),
    service ? null : getGenerated(p.args),
    basis === 'caja' ? null : getGenerated({ ...p.args, by_end: true }),
    getTrend(p.args),
    listMovements({ organization_id: p.org.id, business_id: p.business?.id ?? null, currency, page_size: 10 }),
  ])

  const money = (v: string | null) => formatMoney(v, currency)
  // El medidor compara la cifra con el período anterior: lleno = igual o mayor.
  const ratio = (value: string | null, previous?: string | null) =>
    value !== null && Number(previous) > 0 ? Number(value) / Number(previous) : null
  const span = new URLSearchParams({ periodo: period.key })
  if (period.key === 'rango' && period.from && period.to) {
    span.set('desde', period.from)
    span.set('hasta', period.to)
  }
  const list = (path: string, extra: Record<string, string>) =>
    `${path}?${new URLSearchParams([...span, ...Object.entries(extra)])}`
  const none = 'Sin operaciones'
  const { emision, caja } = a.metrics
  const { receivable, payable } = a.open
  const issued = emision.income_count ? emision.income : null
  const collected = caja.income_count ? caja.income : null
  const cashFlow = caja.income_count + caja.expense_count ? caja.result : null
  const spent = a.metrics.servicio.expense_count > 0
  const estimate = g.estimate!
  const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`
  const labels = {
    servicio: { income: 'Generado', expense: 'Gastos devengados', result: 'Beneficio estimado' },
    emision: { income: 'Facturado', expense: 'Gastos devengados', result: 'Facturado − gastos' },
    caja: { income: 'Cobrado', expense: 'Gastos pagados', result: 'Flujo neto' },
  }[basis]
  const kpi = {
    servicio: list('/invoices', { fecha: 'servicio' }),
    emision: list('/invoices', { fecha: 'emision' }),
    caja: list('/movements', { tipo: 'entradas' }),
  }

  const strip: { label: string; value: string | null; percent?: boolean; hint: React.ReactNode; href?: string }[] = [
    {
      label: 'Gastos devengados',
      value: spent ? estimate.expense : null,
      hint: spent ? (
        <Delta
          current={estimate.expense}
          previous={estimate.previous_expense ?? undefined}
          currency={currency}
          inverse
        />
      ) : (
        'Sin gastos en el período'
      ),
      href: list('/analytics/detail', { tipo: 'accrued', base: 'servicio', moneda: currency }),
    },
    {
      label: 'Beneficio estimado',
      value: g.count || spent ? estimate.result : null,
      hint: 'Generado − gastos devengados',
    },
    {
      label: 'Margen',
      value: estimate.margin,
      percent: true,
      hint: estimate.margin === null ? 'Sin nada generado' : 'Beneficio ÷ generado',
    },
    {
      label: 'Flujo neto',
      value: cashFlow,
      hint: cashFlow === null ? 'Sin movimientos de dinero' : 'Cobrado − gastos pagados',
      href: list('/movements', {}),
    },
    {
      label: 'Gastos por pagar',
      value: payable.amount,
      hint: payable.overdue_count ? `${money(payable.overdue)} vencido` : plural(payable.count, 'gasto', 'gastos'),
      href: '/analytics/receivables',
    },
  ]

  return (
    <div className="relative isolate space-y-4">
      <AmbientBackdrop />
      <div className="rise">
        <ReportHeader params={p} basis={basis} pathname="/overview" />
      </div>
      <ReportNotices metrics={a.metrics} undated={a.undated} basis={basis} currency={currency} />
      {service && g.missing > a.metrics.servicio.missing && (
        <Notice action={{ href: '/settings/currencies', label: 'Registrar tasa' }}>
          Hay facturas sin enviar sin tasa a {currency}: quedaron fuera de lo generado.
        </Notice>
      )}

      <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
        <KpiCard
          title="Generado"
          by="Por período de servicio"
          icon={CircleDollarSign}
          tint="var(--success)"
          currency={currency}
          value={g.count ? g.total : null}
          meter={g.count ? ratio(g.total, g.previous) : null}
          caption={g.count ? <Delta current={g.total} previous={g.previous ?? undefined} currency={currency} /> : none}
          note={Number(g.drafts) > 0 && `${money(g.drafts)} sin enviar`}
          href={kpi.servicio}
          index={1}
        />
        <KpiCard
          title="Facturado"
          by="Por fecha de emisión"
          icon={FileText}
          tint="var(--accent)"
          currency={currency}
          value={issued}
          meter={ratio(issued, a.compare?.emision.income)}
          caption={
            issued === null ? (
              none
            ) : (
              <Delta
                current={issued}
                previous={a.compare?.emision.income_count ? a.compare.emision.income : undefined}
                currency={currency}
              />
            )
          }
          note={issued !== null && plural(emision.income_count, 'factura', 'facturas')}
          href={kpi.emision}
          index={2}
        />
        <KpiCard
          title="Cobrado"
          by="Por fecha de pago"
          icon={HandCoins}
          tint="var(--blue)"
          currency={currency}
          value={collected}
          meter={ratio(collected, a.compare?.caja.income)}
          caption={
            collected === null ? (
              none
            ) : (
              <Delta
                current={collected}
                previous={a.compare?.caja.income_count ? a.compare.caja.income : undefined}
                currency={currency}
              />
            )
          }
          note={collected !== null && plural(caja.income_count, 'cobro', 'cobros')}
          href={kpi.caja}
          index={3}
        />
        <KpiCard
          title="Por cobrar"
          by={`Saldo al ${formatDate(a.at)}`}
          icon={Wallet}
          tint="var(--violet)"
          currency={currency}
          value={receivable.amount}
          // Lleno = nada vencido.
          meter={Number(receivable.amount) > 0 ? 1 - Number(receivable.overdue) / Number(receivable.amount) : null}
          caption={plural(receivable.count, 'factura', 'facturas')}
          note={
            receivable.overdue_count > 0 && <span className="text-expense">{money(receivable.overdue)} vencido</span>
          }
          href="/analytics/receivables"
          index={4}
        />
      </div>
      <ComparedWith params={p} a={a} />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(380px,430px)]">
        <ClientBreakdown
          title={`${labels.income} por cliente`}
          by={
            { servicio: 'Por período de servicio', emision: 'Por fecha de emisión', caja: 'Por fecha de pago' }[basis]
          }
          noun={basis === 'caja' ? ['cobro', 'cobros'] : ['factura', 'facturas']}
          payer={chosen ?? g}
          end={byEnd?.clients.some((c) => c.via) ? byEnd : null}
          before={period.key === 'mes' || /^\d{4}-\d{2}$/.test(period.key) ? 'el mes anterior' : 'el período anterior'}
          href={`/analytics?${p.query()}#clientes`}
          detail={kpi[basis]}
        />
        <div className="flex min-w-0 flex-col gap-4 xl:order-first">
          <Panel className="rise flex flex-1 flex-col" style={{ ['--i' as string]: 5 }}>
            <PanelHeader
              icon={<ChartLine />}
              title="Evolución mensual"
              actions={
                <Button size="sm" asChild>
                  <Link href={`/analytics?${p.query()}`}>Ver reportes</Link>
                </Button>
              }
            />
            {trend.some((s) => s.count > 0) ? (
              <TrendChart points={trend} currency={currency} labels={labels} height={300} fill view="resumen" />
            ) : (
              <EmptyState title="Sin operaciones en estos meses" className="border-t border-border" />
            )}
          </Panel>
          <dl
            className="rise grid grid-cols-2 gap-px overflow-hidden rounded-[16px] border border-border bg-border sm:grid-cols-6"
            style={{ ['--i' as string]: 6 }}
          >
            {strip.map((m, i) => (
              <div
                key={m.label}
                className={`relative bg-surface px-5 py-3.5 ${i < 3 ? 'sm:col-span-2' : 'sm:col-span-3'} ${i === 4 ? 'max-sm:col-span-2' : ''}`}
              >
                <dt className="text-xs text-muted">
                  {m.href ? (
                    <Link href={m.href} className="after:absolute after:inset-0 hover:text-fg">
                      {m.label}
                    </Link>
                  ) : (
                    m.label
                  )}
                </dt>
                <dd className="num mt-0.5 text-lg font-semibold tracking-tight text-fg">
                  {m.value === null ? (
                    '—'
                  ) : m.percent ? (
                    `${m.value} %`
                  ) : (
                    <Amount value={m.value} currency={currency} intro />
                  )}
                </dd>
                <dd className="text-xs text-muted">{m.hint}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      {movements && (
        <Panel className="rise overflow-hidden" style={{ ['--i' as string]: 9 }}>
          <PanelHeader
            icon={<History />}
            title="Movimientos recientes"
            actions={
              <Button size="sm" asChild>
                <Link href="/movements">
                  Ver todos <ArrowRight aria-hidden />
                </Link>
              </Button>
            }
          />
          {movements.items.length === 0 ? (
            <EmptyState title="Sin movimientos" className="border-t border-border" />
          ) : (
            <MovementTable items={movements.items.slice(0, 8)} businesses={p.readable} currency={currency} />
          )}
        </Panel>
      )}
    </div>
  )
}
