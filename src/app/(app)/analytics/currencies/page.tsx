import { ArrowRight, Coins, Scale, TriangleAlert } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { ReportFilters } from '@/components/analytics/report-filters'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { Metric } from '@/components/ui/metric'
import { Panel, PanelHeader } from '@/components/ui/panel'
import { convertedLabel, KIND_LABEL, RATE_KIND_LABEL, type OpKind } from '@/lib/analytics'
import { formatDate, formatMoney, formatRate } from '@/lib/format'
import { resolvePeriod } from '@/lib/period'
import { can } from '@/lib/permissions'
import { STALE_RATE_DAYS } from '@/lib/rates'
import { getActiveCurrencies, getFxReport } from '@/server/queries'
import { requireAppContext } from '@/server/session'

export const metadata: Metadata = { title: 'Consolidación por moneda' }

type SearchParams = Promise<Record<string, string | string[] | undefined>>
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)
const KINDS: OpKind[] = ['service', 'issue', 'cash_in', 'accrued', 'cash_out']
const opHref = (kind: OpKind, id: string) =>
  kind === 'cash_in'
    ? `/payments/${id}`
    : kind === 'issue' || kind === 'service'
      ? `/invoices/${id}`
      : `/expenses/${id}`

export default async function CurrencyReportPage({ searchParams }: { searchParams: SearchParams }) {
  const { org, businesses, scope } = await requireAppContext()
  const readable = businesses.filter((b) => can(b.permissions, 'analytics.read'))
  if (readable.length === 0) notFound()
  const raw = await searchParams
  const period = resolvePeriod(
    { periodo: first(raw.periodo), desde: first(raw.desde), hasta: first(raw.hasta) },
    org.today,
    'anio',
  )
  const currencies = await getActiveCurrencies()
  const wanted = first(raw.moneda)
  const currency = currencies.find((c) => c.code === wanted)?.code ?? org.reporting_currency
  const scoped = scope && readable.some((b) => b.id === scope.id) ? scope : readable.length === 1 ? readable[0]! : null
  const r = await getFxReport({
    organizationId: org.id,
    businessId: scoped?.id,
    from: period.from,
    to: period.to,
    currency,
  })
  const missing = KINDS.filter((k) => k !== 'service').reduce((n, k) => n + (r.consolidated[k]?.missing ?? 0), 0)
  const money = (v: string) => formatMoney(v, currency)
  const dates = period.from && period.to ? `${formatDate(period.from)} – ${formatDate(period.to)}` : period.label

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[13px] text-fg">
            {scoped ? scoped.name : 'Todos los negocios'} · {dates}
          </p>
          <p className="text-xs text-muted">{convertedLabel(currency)}</p>
        </div>
        <Suspense>
          <ReportFilters period={period} currency={currency} currencies={currencies} />
        </Suspense>
      </div>

      {missing > 0 && (
        <div
          role="status"
          className="flex flex-wrap items-center gap-3 rounded-[12px] border border-expense/30 bg-expense-soft px-4 py-3 text-[13px] text-expense"
        >
          <TriangleAlert className="size-4 shrink-0" aria-hidden />
          <span className="flex-1 basis-60">
            {missing === 1 ? '1 operación no tiene' : `${missing} operaciones no tienen`} tasa a {currency} en su fecha.
            Fuera de los totales convertidos; el detalle está abajo.
          </span>
          <Button size="sm" asChild>
            <Link href="/settings/currencies">Registrar tasa</Link>
          </Button>
        </div>
      )}

      <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {KINDS.map((k) => (
          <Metric
            key={k}
            label={KIND_LABEL[k]}
            value={r.consolidated[k] ? money(r.consolidated[k]!.converted) : '—'}
            hint={r.consolidated[k]?.missing ? `${r.consolidated[k]!.missing} sin tasa, fuera del total` : undefined}
          />
        ))}
      </dl>

      <Panel>
        <PanelHeader
          icon={<Coins />}
          title="Por moneda original"
          description="Cada importe en su moneda y lo que aporta al total convertido. Las bases no se suman entre sí."
        />
        {r.totals.length === 0 ? (
          <EmptyState title="Sin operaciones en este período" className="border-t border-border" />
        ) : (
          <div className="overflow-x-auto border-t border-border">
            <table className="w-full min-w-[640px] text-left text-[13px]">
              <thead className="text-xs text-subtle">
                <tr className="border-b border-border">
                  <th scope="col" className="px-5 py-2.5 font-medium">
                    Base
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right font-medium">
                    Operaciones
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right font-medium">
                    Importe original
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right font-medium">
                    Sin tasa
                  </th>
                  <th scope="col" className="px-5 py-2.5 text-right font-medium">
                    En {currency}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {KINDS.flatMap((k) =>
                  r.totals
                    .filter((t) => t.kind === k)
                    .map((t) => (
                      <tr key={`${k}-${t.currency}`}>
                        <th scope="row" className="px-5 py-2.5 font-normal text-fg">
                          {KIND_LABEL[k]}
                        </th>
                        <td className="num px-3 py-2.5 text-right text-muted">{t.count}</td>
                        <td className="num px-3 py-2.5 text-right text-fg">
                          {formatMoney(t.amount, t.currency)}{' '}
                          <span className="font-mono text-xs text-subtle">{t.currency}</span>
                        </td>
                        <td className="num px-3 py-2.5 text-right text-expense">
                          {t.missing_count > 0 ? formatMoney(t.missing_amount, t.currency) : ''}
                        </td>
                        <td className="num px-5 py-2.5 text-right font-medium text-fg">
                          {t.missing_count === t.count ? '—' : money(t.converted)}
                        </td>
                      </tr>
                    )),
                )}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <div className="grid items-start gap-4 xl:grid-cols-2">
        <Panel>
          <PanelHeader
            title="Tasas usadas"
            description="La última registrada en la fecha de cada factura, cobro o gasto."
            actions={
              <Button size="sm" asChild>
                <Link href="/settings/currencies">Monedas y tasas</Link>
              </Button>
            }
          />
          {r.rates.length === 0 ? (
            <p className="border-t border-border px-5 py-6 text-center text-[13px] text-muted">
              Ninguna operación de este período necesitó conversión.
            </p>
          ) : (
            <ul className="divide-y divide-border border-t border-border">
              {r.rates.map((t) => (
                <li key={`${t.currency}-${t.rate_date}-${t.kind}-${t.rate}`} className="px-5 py-3 text-[13px]">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="num flex items-center gap-1 text-fg">
                      1 {t.currency} <ArrowRight className="size-3 text-subtle" aria-label="equivale a" />{' '}
                      {formatRate(t.rate)} {currency}
                    </span>
                    {t.kind !== 'direct' && <Badge>{RATE_KIND_LABEL[t.kind]}</Badge>}
                    {t.max_age_days > STALE_RATE_DAYS && <Badge tone="warning">No actualizada</Badge>}
                  </div>
                  <p className="num mt-0.5 text-xs text-muted">
                    Tasa del {formatDate(t.rate_date)} · {t.operations}{' '}
                    {t.operations === 1 ? 'operación' : 'operaciones'}, la última del {formatDate(t.last_used)}
                    {t.max_age_days > STALE_RATE_DAYS && ` (${t.max_age_days} días después)`}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel>
          <PanelHeader
            icon={<Scale />}
            title="Diferencias de cambio realizadas"
            description="Lo pagado a la tasa de su fecha frente al documento a la suya. Se informa aparte: no entra en ingresos ni gastos."
            actions={
              r.differences.count > r.differences.missing && (
                <span
                  className={`num text-[15px] font-semibold ${Number(r.differences.total) < 0 ? 'text-danger' : 'text-success'}`}
                >
                  {money(r.differences.total)}
                </span>
              )
            }
          />
          {r.differences.count === 0 ? (
            <p className="border-t border-border px-5 py-6 text-center text-[13px] text-muted">
              No hay pagos en otra moneda en este período.
            </p>
          ) : (
            <ul className="divide-y divide-border border-t border-border">
              {r.differences.items.map((d, i) => (
                <li key={i} className="flex items-start gap-3 px-5 py-3 text-[13px]">
                  <div className="min-w-0 flex-1">
                    <Link
                      href={d.kind === 'payment' ? `/payments/${d.source_id}` : `/expenses/${d.source_id}`}
                      className="block truncate text-fg hover:underline"
                    >
                      {d.kind === 'payment' ? 'Cobro de ' : 'Pago de '}
                      {d.ref}
                    </Link>
                    <p className="num text-xs text-muted">
                      {formatDate(d.pay_date)} · {formatMoney(d.pay_amount, d.pay_currency)} {d.pay_currency}
                      {d.booked && d.settled ? ` · ${money(d.booked)} → ${money(d.settled)}` : ''}
                    </p>
                  </div>
                  {d.difference === null ? (
                    <Badge tone="warning">Sin tasa</Badge>
                  ) : (
                    <span
                      className={`num ${Number(d.difference) < 0 ? 'text-danger' : Number(d.difference) > 0 ? 'text-success' : 'text-muted'}`}
                    >
                      {Number(d.difference) > 0 ? '+' : ''}
                      {money(d.difference)}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      {r.missing.length > 0 && (
        <Panel>
          <PanelHeader
            icon={<TriangleAlert />}
            title="Operaciones sin tasa"
            description={`Registra una tasa a ${currency} con fecha igual o anterior a la de cada una para incluirlas. No se inventa ninguna.`}
          />
          <ul className="divide-y divide-border border-t border-border">
            {r.missing.map((m) => (
              <li
                key={`${m.kind}-${m.source_id}-${m.date}`}
                className="flex items-center gap-3 px-5 py-2.5 text-[13px]"
              >
                <span className="num w-24 shrink-0 text-muted">{formatDate(m.date)}</span>
                <Link href={opHref(m.kind, m.source_id)} className="min-w-0 flex-1 truncate text-fg hover:underline">
                  {m.ref ?? 'Sin referencia'} <span className="text-muted">· {KIND_LABEL[m.kind]}</span>
                </Link>
                <span className="num text-fg">
                  {formatMoney(m.amount, m.currency)}{' '}
                  <span className="font-mono text-xs text-subtle">{m.currency}</span>
                </span>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </div>
  )
}
