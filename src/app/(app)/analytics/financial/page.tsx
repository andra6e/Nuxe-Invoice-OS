import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ClientBreakdown } from '@/components/analytics/client-breakdown'
import { ComparedWith, Delta, Notice, ReportHeader, ReportNotices } from '@/components/analytics/report-parts'
import { Amount } from '@/components/ui/amount'
import { Panel } from '@/components/ui/panel'
import { figures } from '@/lib/figures'
import { formatDate, formatMoney } from '@/lib/format'
import { getAnalytics, getGenerated } from '@/server/queries'
import { reportParams, type RawParams } from '@/server/report-params'

export const metadata: Metadata = { title: 'Análisis financiero' }

type Figure = {
  label: string
  value: string | null
  /** Es un porcentaje, no un importe. */
  percent?: boolean
  hint: React.ReactNode
  href?: string
}

/** De dónde sale cada resultado: lo generado, el dinero que se movió y lo que queda pendiente, sin mezclarlos. */
export default async function FinancialPage({ searchParams }: { searchParams: Promise<RawParams> }) {
  const p = await reportParams(await searchParams, 'anio')
  if (!p) notFound()
  const { basis, currency, period } = p
  const toDate = { compare_from: period.previousToDate?.from ?? null, compare_to: period.previousToDate?.to ?? null }
  const full = { compare_from: period.previous?.from ?? null, compare_to: period.previous?.to ?? null }
  const service = basis === 'servicio'
  const [a, g, chosen, byEnd] = await Promise.all([
    getAnalytics({ ...p.args, ...toDate }, ['metrics', 'open']),
    getGenerated({ ...p.args, ...full, basis: 'service' }),
    service ? null : getGenerated(p.args),
    basis === 'caja' ? null : getGenerated({ ...p.args, by_end: true }),
  ])

  const f = figures(a, g)
  const money = (v: string | null) => formatMoney(v, currency)
  const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`
  const detail = (tipo: string, base: string) => `/analytics/detail?${p.query({ tipo, base })}`
  const span = { periodo: period.key, ...(period.key === 'rango' && { desde: period.from!, hasta: period.to! }) }
  const list = (path: string, extra: Record<string, string> = {}) =>
    `${path}?${new URLSearchParams({ ...span, ...extra })}`
  const delta = (x: { value: string | null; previous?: string }, none: string, inverse?: boolean) =>
    x.value === null ? none : <Delta current={x.value} previous={x.previous} currency={currency} inverse={inverse} />
  const { receivable, payable } = a.open
  const late = (o: typeof payable, one: string, many: string) =>
    o.overdue_count ? <span className="text-expense">{money(o.overdue)} vencido</span> : plural(o.count, one, many)

  const groups: { title: string; by: string; items: Figure[] }[] = [
    {
      title: 'Resultado',
      by: 'Por período de servicio',
      items: [
        {
          label: 'Generado',
          value: f.generated.value,
          hint: delta(f.generated, 'Sin operaciones'),
          href: list('/invoices', { fecha: 'servicio' }),
        },
        {
          label: 'Gastos devengados',
          value: f.accrued.value,
          hint: delta(f.accrued, 'Sin gastos en el período', true),
          href: detail('accrued', 'servicio'),
        },
        { label: 'Beneficio neto', value: f.profit.value, hint: 'Generado − gastos devengados' },
        {
          label: 'Margen',
          value: f.margin,
          percent: true,
          hint: f.margin === null ? 'Sin nada generado' : 'Beneficio ÷ generado',
        },
      ],
    },
    {
      title: 'Facturación y caja',
      by: 'Por fecha de emisión y de pago',
      items: [
        {
          label: 'Facturado',
          value: f.issued.value,
          hint: delta(f.issued, 'Sin facturas emitidas'),
          href: list('/invoices', { fecha: 'emision' }),
        },
        {
          label: 'Cobrado',
          value: f.collected.value,
          hint: delta(f.collected, 'Sin cobros'),
          href: list('/movements', { tipo: 'entradas' }),
        },
        {
          label: 'Gastos pagados',
          value: f.paid.value,
          hint: delta(f.paid, 'Sin pagos', true),
          href: list('/movements', { tipo: 'salidas' }),
        },
        {
          label: 'Flujo neto',
          value: f.cash.value,
          hint: f.cash.value === null ? 'Sin movimientos de dinero' : 'Cobrado − gastos pagados',
          href: list('/movements'),
        },
      ],
    },
    {
      title: 'Pendiente',
      by: `Saldo al ${formatDate(a.at)}`,
      items: [
        {
          label: 'Por cobrar',
          value: receivable.amount,
          hint: late(receivable, 'factura', 'facturas'),
          href: '/analytics/receivables',
        },
        {
          label: 'Gastos por pagar',
          value: payable.amount,
          hint: late(payable, 'gasto', 'gastos'),
          href: '/analytics/receivables',
        },
      ],
    },
  ]
  const income = { servicio: 'Generado', emision: 'Facturado', caja: 'Cobrado' }[basis]

  return (
    <>
      <ReportHeader
        params={p}
        basis={basis}
        pathname="/analytics/financial"
        clientName={g.clients.find((c) => c.id === p.clientId)?.name}
      />
      <ReportNotices metrics={a.metrics} undated={a.undated} basis={basis} currency={currency} />
      {service && g.missing > a.metrics.servicio.missing && (
        <Notice action={{ href: '/settings/currencies', label: 'Registrar tasa' }}>
          Hay facturas sin enviar sin tasa a {currency}: quedaron fuera de lo generado.
        </Notice>
      )}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,2fr)_minmax(0,1fr)]">
        {groups.map((group, n) => (
          <Panel deep key={group.title} className="rise px-5 py-4" style={{ ['--i' as string]: n }}>
            <h2 className="text-[15px] leading-6 font-medium text-fg">{group.title}</h2>
            <p className="text-xs text-muted">{group.by}</p>
            <dl className={`mt-4 grid grid-cols-2 gap-x-5 gap-y-5 ${group.items.length > 2 ? '' : 'xl:grid-cols-1'}`}>
              {group.items.map((m) => (
                <div key={m.label} className="relative min-w-0">
                  <dt className="text-xs text-muted">
                    {m.href ? (
                      <Link href={m.href} className="after:absolute after:inset-0 hover:text-fg hover:underline">
                        {m.label}
                      </Link>
                    ) : (
                      m.label
                    )}
                  </dt>
                  <dd className="num mt-0.5 text-lg font-semibold tracking-tight text-fg md:text-xl">
                    {m.value === null ? (
                      '—'
                    ) : m.percent ? (
                      `${m.value} %`
                    ) : (
                      <Amount value={m.value} currency={currency} />
                    )}
                  </dd>
                  <dd className="text-xs text-muted">{m.hint}</dd>
                </div>
              ))}
            </dl>
          </Panel>
        ))}
      </div>
      <ComparedWith params={p} a={a} />

      <ClientBreakdown
        title={`${income} por cliente`}
        by={{ servicio: 'Por período de servicio', emision: 'Por fecha de emisión', caja: 'Por fecha de pago' }[basis]}
        noun={basis === 'caja' ? ['cobro', 'cobros'] : ['factura', 'facturas']}
        payer={chosen ?? g}
        end={byEnd?.clients.some((c) => c.via) ? byEnd : null}
        before={period.key === 'mes' || /^\d{4}-\d{2}$/.test(period.key) ? 'el mes anterior' : 'el período anterior'}
        href={`/analytics?${p.query()}#clientes`}
        detail={
          basis === 'caja'
            ? list('/movements', { tipo: 'entradas' })
            : list('/invoices', { fecha: basis === 'servicio' ? 'servicio' : 'emision' })
        }
      />
    </>
  )
}
