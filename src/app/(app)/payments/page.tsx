import { HandCoins, Plus } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { UrlFilters } from '@/components/forms/url-filters'
import { MoneyTabs } from '@/components/movements/money-tabs'
import { PaymentStatusBadge } from '@/components/payments/payment-status'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { Pagination } from '@/components/ui/pagination'
import { Panel, PanelHeader } from '@/components/ui/panel'
import { StatStrip } from '@/components/ui/stat-strip'
import { formatDate, formatMoney } from '@/lib/format'
import { can } from '@/lib/permissions'
import { resolvePeriod } from '@/lib/period'
import { paymentListParamsSchema } from '@/lib/schemas'
import { getYears, listPayments } from '@/server/queries'
import { first, type RawParams } from '@/server/report-params'
import { requireAppContext } from '@/server/session'

export const metadata: Metadata = { title: 'Cobros' }

const STATUS = [
  ['all', 'Todos'],
  ['confirmed', 'Confirmados'],
  ['unallocated', 'Con saldo a favor'],
  ['void', 'Anulados'],
] as const

export default async function PaymentsPage({ searchParams }: { searchParams: Promise<RawParams> }) {
  const { org, businesses, scope } = await requireAppContext()
  const readable = businesses.filter((b) => can(b.permissions, 'payments.read'))
  if (readable.length === 0) notFound()

  const raw = Object.fromEntries(Object.entries(await searchParams).map(([k, v]) => [k, first(v)]))
  const f = paymentListParamsSchema.parse(raw)
  const period = resolvePeriod(raw, org.today, 'todo')
  const scoped = scope && readable.some((b) => b.id === scope.id) ? scope : null

  const [page, years] = await Promise.all([
    listPayments({
      organizationId: org.id,
      businessId: scoped?.id,
      status: f.estado,
      q: f.q,
      from: period.from ?? undefined,
      to: period.to ?? undefined,
      page: f.pagina,
      pageSize: f.por,
    }),
    getYears(org.id, org.today),
  ])

  const canRecord = businesses.some((b) => b.active && can(b.permissions, 'payments.record'))
  const canAllocate = readable.some((b) => can(b.permissions, 'payments.allocate'))
  const filtered = !!f.q || f.estado !== 'all' || period.key !== 'todo'
  const byId = new Map(businesses.map((b) => [b.id, b]))

  return (
    <div className="space-y-4">
      <MoneyTabs current="/payments" payments reconcile={canAllocate} />
      {page.summary.length > 0 && (
        <StatStrip
          stats={[
            {
              label: 'Cobrado',
              amounts: page.summary.map((x) => ({ value: x.received, currency: x.currency })),
              tone: 'text-success',
            },
            {
              label: 'Sin asignar a facturas',
              amounts: page.summary.map((x) => ({ value: x.unallocated, currency: x.currency })),
              tone: page.summary.some((x) => Number(x.unallocated) > 0) ? 'text-expense' : undefined,
            },
          ]}
        />
      )}

      <Panel>
        <PanelHeader
          icon={<HandCoins />}
          title="Cobros"
          description={scoped ? scoped.name : 'Todos los negocios'}
          actions={
            <div className="flex flex-wrap gap-2">
              {canRecord && (
                <Button asChild variant="primary">
                  <Link href="/payments/new">
                    <Plus /> Registrar cobro
                  </Link>
                </Button>
              )}
            </div>
          }
        />
        <Suspense>
          <UrlFilters
            label="Buscar pagos"
            placeholder="Buscar por cliente, referencia o factura"
            chips={{ param: 'estado', label: 'Estado', options: STATUS }}
            period={{ value: period, years }}
          />
        </Suspense>

        {page.items.length === 0 ? (
          <EmptyState
            icon={<HandCoins />}
            title={filtered ? 'Ningún cobro coincide' : 'Sin cobros todavía'}
            description={
              filtered ? 'Prueba con otra búsqueda, estado o período.' : 'Los cobros que registres aparecerán aquí.'
            }
            className="border-t border-border"
          />
        ) : (
          <div className="overflow-x-auto border-t border-border">
            <table className="w-full text-left text-[13px]">
              <caption className="sr-only">Cobros</caption>
              <thead className="text-xs text-subtle">
                <tr className="border-b border-border">
                  <th scope="col" className="px-5 py-2.5 font-medium">
                    Cliente
                  </th>
                  <th scope="col" className="hidden px-3 py-2.5 font-medium md:table-cell">
                    Fecha
                  </th>
                  <th scope="col" className="hidden px-3 py-2.5 font-medium lg:table-cell">
                    Facturas
                  </th>
                  <th scope="col" className="hidden px-3 py-2.5 font-medium sm:table-cell">
                    Estado
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right font-medium">
                    Importe
                  </th>
                  <th scope="col" className="hidden px-5 py-2.5 text-right font-medium md:table-cell">
                    Sin asignar
                  </th>
                </tr>
              </thead>
              <tbody>
                {page.items.map((p) => {
                  const business = byId.get(p.business_id)
                  const status = <PaymentStatusBadge status={p.status} unallocated={p.unallocated} />
                  return (
                    <tr key={p.id} className="group border-b border-border last:border-0 hover:bg-surface-2/50">
                      <td className="px-5 py-3">
                        <Link href={`/payments/${p.id}`} className="block min-w-0">
                          <span className="flex items-center gap-2 font-medium text-fg">
                            <span
                              aria-hidden
                              className="size-2 shrink-0 rounded-full"
                              style={{ background: business?.accent }}
                            />
                            <span className="max-w-[260px] truncate group-hover:underline group-hover:underline-offset-2">
                              {p.client_name}
                            </span>
                            <span className="sr-only">{business?.name}</span>
                          </span>
                          <span className="mt-0.5 block max-w-[280px] truncate text-muted">
                            {[p.method_name, p.reference].filter(Boolean).join(' · ') || 'Sin método'}
                            <span className="num md:hidden"> · {formatDate(p.payment_date, 'Sin fecha')}</span>
                          </span>
                        </Link>
                        <span className="mt-1 inline-block sm:hidden">{status}</span>
                      </td>
                      <td className="num hidden px-3 py-3 whitespace-nowrap text-muted md:table-cell">
                        {formatDate(p.payment_date, 'Sin fecha')}
                      </td>
                      <td className="num hidden max-w-[220px] truncate px-3 py-3 text-muted lg:table-cell">
                        {p.invoices.length > 0 ? p.invoices.join(', ') : '—'}
                      </td>
                      <td className="hidden px-3 py-3 sm:table-cell">{status}</td>
                      <td
                        className={`num px-3 py-3 text-right whitespace-nowrap ${p.status === 'void' ? 'text-subtle line-through' : 'text-fg'}`}
                      >
                        {formatMoney(p.amount, p.currency)}
                      </td>
                      <td className="num hidden px-5 py-3 text-right whitespace-nowrap text-muted md:table-cell">
                        {p.status === 'confirmed' && Number(p.unallocated) > 0
                          ? formatMoney(p.unallocated, p.currency)
                          : '—'}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
        {(page.total > 0 || f.pagina > 1) && (
          <Pagination
            pathname="/payments"
            params={{
              q: f.q || undefined,
              estado: f.estado === 'all' ? undefined : f.estado,
              periodo: period.key === 'todo' ? undefined : period.key,
              desde: period.key === 'rango' ? period.from! : undefined,
              hasta: period.key === 'rango' ? period.to! : undefined,
              por: f.por === 25 ? undefined : String(f.por),
            }}
            page={page.page}
            pageSize={page.page_size}
            total={page.total}
            noun={['cobro', 'cobros']}
          />
        )}
      </Panel>
    </div>
  )
}
