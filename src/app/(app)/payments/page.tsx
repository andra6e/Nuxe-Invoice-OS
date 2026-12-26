import { HandCoins, Plus, Scale } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Fragment, Suspense } from 'react'
import { UrlFilters } from '@/components/forms/url-filters'
import { PaymentStatusBadge } from '@/components/payments/payment-status'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { Metric } from '@/components/ui/metric'
import { Pagination } from '@/components/ui/pagination'
import { Panel, PanelHeader } from '@/components/ui/panel'
import { formatDate, formatMoney } from '@/lib/format'
import { can } from '@/lib/permissions'
import { paymentListParamsSchema } from '@/lib/schemas'
import { listPayments } from '@/server/queries'
import { requireAppContext } from '@/server/session'

export const metadata: Metadata = { title: 'Pagos' }

type SearchParams = Promise<Record<string, string | string[] | undefined>>

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)

const STATUS = [
  ['all', 'Todos'],
  ['confirmed', 'Confirmados'],
  ['unallocated', 'Con saldo a favor'],
  ['void', 'Anulados'],
] as const

export default async function PaymentsPage({ searchParams }: { searchParams: SearchParams }) {
  const { org, businesses, scope } = await requireAppContext()
  const readable = businesses.filter((b) => can(b.permissions, 'payments.read'))
  if (readable.length === 0) notFound()

  const raw = await searchParams
  const f = paymentListParamsSchema.parse(Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, first(v)])))
  const scoped = scope && readable.some((b) => b.id === scope.id) ? scope : null

  const page = await listPayments({
    organizationId: org.id,
    businessId: scoped?.id,
    status: f.estado,
    q: f.q,
    from: f.desde,
    to: f.hasta,
    page: f.pagina,
    pageSize: f.por,
  })

  const canRecord = businesses.some((b) => b.active && can(b.permissions, 'payments.record'))
  const canAllocate = readable.some((b) => can(b.permissions, 'payments.allocate'))
  const filtered = !!f.q || f.estado !== 'all' || !!f.desde || !!f.hasta
  const byId = new Map(businesses.map((b) => [b.id, b]))
  const period =
    f.desde || f.hasta
      ? `${f.desde ? formatDate(f.desde) : 'Desde el inicio'} – ${f.hasta ? formatDate(f.hasta) : 'hoy'}`
      : 'Todo el historial'

  return (
    <div className="space-y-4">
      {page.summary.length > 0 && (
        <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {page.summary.map((s) => (
            <Fragment key={s.currency}>
              <Metric
                label={`Cobrado · ${s.currency}`}
                value={formatMoney(s.received, s.currency)}
                hint={`${s.count} ${s.count === 1 ? 'cobro' : 'cobros'} · ${period}`}
              />
              <Metric
                label={`Saldo a favor sin asignar · ${s.currency}`}
                value={formatMoney(s.unallocated, s.currency)}
                tone={Number(s.unallocated) > 0 ? 'warning' : undefined}
              />
            </Fragment>
          ))}
        </dl>
      )}

      <Panel>
        <PanelHeader
          icon={<HandCoins />}
          title="Pagos"
          description={
            scoped ? `Cobros de ${scoped.name} por fecha de cobro` : `Cobros de todos los negocios de ${org.name}`
          }
          actions={
            <div className="flex flex-wrap gap-2">
              {canAllocate && (
                <Button asChild>
                  <Link href="/payments/reconcile">
                    <Scale /> Conciliación
                  </Link>
                </Button>
              )}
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
            selects={[{ param: 'estado', label: 'Estado', options: STATUS }]}
            dates="Fecha del cobro"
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
              desde: f.desde,
              hasta: f.hasta,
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
