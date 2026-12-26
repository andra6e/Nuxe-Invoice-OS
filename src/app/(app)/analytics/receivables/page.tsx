import { HandCoins, Receipt, Users } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Notice, ReportHeader } from '@/components/analytics/report-parts'
import { Button } from '@/components/ui/button'
import { Metric } from '@/components/ui/metric'
import { Panel, PanelHeader } from '@/components/ui/panel'
import { BUCKET_LABEL } from '@/lib/analytics'
import { formatDate, formatMoney } from '@/lib/format'
import { getAnalytics, getDebtors } from '@/server/queries'
import { reportParams, type RawParams } from '@/server/report-params'
import type { Debtor, OpenSummary } from '@/server/types'

export const metadata: Metadata = { title: 'Cuentas por cobrar y pagar' }

export default async function ReceivablesPage({ searchParams }: { searchParams: Promise<RawParams> }) {
  const p = await reportParams(await searchParams, 'anio')
  if (!p) notFound()
  const [a, debtors] = await Promise.all([getAnalytics(p.args, ['open', 'collection', 'clients']), getDebtors(p.args)])
  const { receivable, payable } = a.open
  const money = (v: string) => formatMoney(v, p.currency)
  const missing = receivable.missing + payable.missing
  const docs = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

  return (
    <>
      <ReportHeader
        params={p}
        pathname="/analytics/receivables"
        clientName={a.clients.find((c) => c.id === p.clientId)?.name}
        csv={p.query({ tipo: 'receivable' })}
      />
      {missing > 0 && (
        <Notice action={{ href: '/settings/currencies', label: 'Registrar tasa' }}>
          {docs(missing, 'saldo no tiene', 'saldos no tienen')} tasa a {p.currency} en la fecha del documento y{' '}
          {missing === 1 ? 'quedó' : 'quedaron'} fuera de los totales.
        </Notice>
      )}
      <dl className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Metric
          label="Por cobrar"
          value={money(receivable.amount)}
          hint={docs(receivable.count, 'factura pendiente', 'facturas pendientes')}
        />
        <Metric
          label="Vencido por cobrar"
          value={money(receivable.overdue)}
          hint={docs(receivable.overdue_count, 'factura vencida', 'facturas vencidas')}
          tone={receivable.overdue_count ? 'danger' : undefined}
        />
        <Metric
          label="Gastos por pagar"
          value={money(payable.amount)}
          hint={`${docs(payable.count, 'gasto pendiente', 'gastos pendientes')}${payable.overdue_count ? `, ${docs(payable.overdue_count, 'vencido', 'vencidos')}` : ''}`}
          tone={payable.overdue_count ? 'warning' : undefined}
        />
        <Metric
          label="Días promedio de cobro"
          value={a.collection.days === null ? '—' : a.collection.days}
          hint={
            a.collection.count
              ? `${docs(a.collection.count, 'factura saldada', 'facturas saldadas')} en el período`
              : 'Ninguna factura se saldó en el período'
          }
        />
      </dl>
      <Debtors rows={debtors} currency={p.currency} at={a.at} />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Aging
          title="Antigüedad de lo que te deben"
          icon={<HandCoins />}
          summary={receivable}
          color="var(--chart-in)"
          currency={p.currency}
          href={`/analytics/detail?${p.query({ tipo: 'receivable' })}`}
        />
        <Aging
          title="Antigüedad de lo que debes"
          icon={<Receipt />}
          summary={payable}
          color="var(--chart-out)"
          currency={p.currency}
          href={`/analytics/detail?${p.query({ tipo: 'payable' })}`}
        />
      </div>
    </>
  )
}

/** Quién debe y qué facturas, de más a menos. */
function Debtors({ rows, currency, at }: { rows: Debtor[]; currency: string; at: string }) {
  if (rows.length === 0) return null
  return (
    <Panel>
      <PanelHeader icon={<Users />} title="Quién te debe" description={`Al ${formatDate(at)}`} />
      <ul className="divide-y divide-border border-t border-border">
        {rows.map((c) => (
          <li key={c.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3 text-[13px]">
            <Link href={`/clients/${c.id}`} className="min-w-0 basis-40 truncate font-medium text-fg hover:underline">
              {c.name}
            </Link>
            <ul className="order-last flex min-w-0 basis-full flex-wrap gap-1.5 sm:order-none sm:flex-1 sm:basis-0">
              {c.invoices.map((i) => (
                <li key={i.id}>
                  <Link
                    href={`/invoices/${i.id}`}
                    className="num inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-2/50 px-2 py-1 text-xs text-muted transition-colors hover:border-border-strong hover:text-fg"
                  >
                    {i.number && `${i.number} · `}
                    {formatMoney(i.balance, i.currency)} ·{' '}
                    {i.number === null ? 'sin enviar' : i.days > 0 ? `${i.days} días` : 'por vencer'}
                  </Link>
                </li>
              ))}
            </ul>
            <span className="num ml-auto text-[15px] font-semibold text-fg">{formatMoney(c.amount, currency)}</span>
          </li>
        ))}
      </ul>
    </Panel>
  )
}

function Aging({
  title,
  icon,
  summary,
  color,
  currency,
  href,
}: {
  title: string
  icon: React.ReactNode
  summary: OpenSummary
  color: string
  currency: string
  href: string
}) {
  const max = Math.max(...summary.buckets.map((b) => Number(b.amount)), 0)
  return (
    <Panel>
      <PanelHeader
        icon={icon}
        title={title}
        description="Días desde el vencimiento o la emisión"
        actions={
          <Button size="sm" className="no-print" asChild>
            <Link href={href}>Ver documentos</Link>
          </Button>
        }
      />
      <ul className="space-y-3 px-5 pb-5 text-[13px]">
        {summary.buckets.map((b) => (
          <li key={b.bucket} className="grid grid-cols-[108px_1fr_auto] items-center gap-3">
            <span className="text-muted">{BUCKET_LABEL[b.bucket]}</span>
            <span aria-hidden className="h-3">
              <span
                className="block h-full rounded-r-[4px]"
                style={{
                  width: max ? `${(Number(b.amount) / max) * 100}%` : 0,
                  minWidth: Number(b.amount) > 0 ? 3 : 0,
                  background: color,
                }}
              />
            </span>
            <span className="num text-right text-fg">
              {formatMoney(b.amount, currency)} <span className="text-xs text-subtle">({b.count})</span>
            </span>
          </li>
        ))}
      </ul>
    </Panel>
  )
}
