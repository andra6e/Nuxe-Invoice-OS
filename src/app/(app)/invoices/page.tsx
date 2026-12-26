import { FileText, Plus } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { ListFilters } from '@/components/invoices/invoice-filters'
import { InvoiceStatusBadge } from '@/components/invoices/invoice-status'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { Metric } from '@/components/ui/metric'
import { Pagination } from '@/components/ui/pagination'
import { Panel, PanelHeader } from '@/components/ui/panel'
import { formatDate, formatMoney } from '@/lib/format'
import { can } from '@/lib/permissions'
import { invoiceListParamsSchema } from '@/lib/schemas'
import { listInvoices } from '@/server/queries'
import { requireAppContext } from '@/server/session'

export const metadata: Metadata = { title: 'Facturas' }

type SearchParams = Promise<Record<string, string | string[] | undefined>>

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)

export default async function InvoicesPage({ searchParams }: { searchParams: SearchParams }) {
  const { org, businesses, scope } = await requireAppContext()
  const readable = businesses.filter(
    (b) => can(b.permissions, 'invoices.read') && can(b.permissions, 'invoices.read_amounts'),
  )
  if (readable.length === 0) notFound()

  const raw = await searchParams
  const f = invoiceListParamsSchema.parse(Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, first(v)])))
  const scoped = scope && readable.some((b) => b.id === scope.id) ? scope : null

  const page = await listInvoices({
    organizationId: org.id,
    businessId: scoped?.id,
    status: f.estado,
    q: f.q,
    page: f.pagina,
    pageSize: f.por,
  })

  const canCreate = businesses.some((b) => b.active && can(b.permissions, 'invoices.write_draft'))
  const filtered = !!f.q || f.estado !== 'all'
  const byId = new Map(businesses.map((b) => [b.id, b]))
  const newButton = canCreate && (
    <Button asChild variant="primary">
      <Link href="/invoices/new">
        <Plus /> Nueva factura
      </Link>
    </Button>
  )

  return (
    <div className="space-y-4">
      {page.summary.length > 0 && (
        <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {page.summary.map((s) => (
            <div key={s.currency} className="contents">
              <Metric label={`Por cobrar · ${s.currency}`} value={formatMoney(s.receivable, s.currency)} />
              <Metric
                label={`Vencido · ${s.currency}`}
                value={formatMoney(s.overdue, s.currency)}
                tone={Number(s.overdue) > 0 ? 'danger' : undefined}
              />
            </div>
          ))}
        </dl>
      )}

      <Panel>
        <PanelHeader
          icon={<FileText />}
          title="Facturas"
          description={scoped ? `Facturas de ${scoped.name}` : `Todos los negocios de ${org.name}`}
          actions={newButton}
        />
        <Suspense>
          <ListFilters withStatus label="Buscar facturas" placeholder="Buscar por número o cliente" />
        </Suspense>

        {page.items.length === 0 ? (
          <EmptyState
            icon={<FileText />}
            title={filtered ? 'Ninguna factura coincide' : 'Sin facturas todavía'}
            description={filtered ? 'Prueba con otra búsqueda o estado.' : 'Las facturas que crees aparecerán aquí.'}
            className="border-t border-border"
          />
        ) : (
          <div className="overflow-x-auto border-t border-border">
            <table className="w-full text-left text-[13px]">
              <caption className="sr-only">Facturas</caption>
              <thead className="text-xs text-subtle">
                <tr className="border-b border-border">
                  <th scope="col" className="px-5 py-2.5 font-medium">
                    Factura
                  </th>
                  <th scope="col" className="hidden px-3 py-2.5 font-medium md:table-cell">
                    Emisión
                  </th>
                  <th scope="col" className="hidden px-3 py-2.5 font-medium lg:table-cell">
                    Vence
                  </th>
                  <th scope="col" className="hidden px-3 py-2.5 font-medium sm:table-cell">
                    Estado
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right font-medium">
                    Total
                  </th>
                  <th scope="col" className="hidden px-5 py-2.5 text-right font-medium md:table-cell">
                    Saldo
                  </th>
                </tr>
              </thead>
              <tbody>
                {page.items.map((i) => {
                  const business = byId.get(i.business_id)
                  const status = (
                    <InvoiceStatusBadge status={i.status} overdue={i.overdue} paid={i.paid} balance={i.balance} />
                  )
                  return (
                    <tr key={i.id} className="group border-b border-border last:border-0 hover:bg-surface-2/50">
                      <td className="px-5 py-3">
                        <Link href={`/invoices/${i.id}`} className="block min-w-0">
                          <span className="flex items-center gap-2 font-medium text-fg">
                            <span
                              aria-hidden
                              className="size-2 shrink-0 rounded-full"
                              style={{ background: business?.accent }}
                            />
                            <span className="num group-hover:underline group-hover:underline-offset-2">
                              {i.number ?? 'Borrador'}
                            </span>
                            <span className="sr-only">{business?.name}</span>
                          </span>
                          <span className="mt-0.5 block max-w-[280px] truncate text-muted">{i.client_name}</span>
                        </Link>
                        <span className="mt-1 inline-block sm:hidden">{status}</span>
                      </td>
                      <td className="num hidden px-3 py-3 whitespace-nowrap text-muted md:table-cell">
                        {formatDate(i.issue_date)}
                      </td>
                      <td className="num hidden px-3 py-3 whitespace-nowrap text-muted lg:table-cell">
                        {formatDate(i.due_date)}
                      </td>
                      <td className="hidden px-3 py-3 sm:table-cell">{status}</td>
                      <td className="num px-3 py-3 text-right whitespace-nowrap text-fg">
                        {formatMoney(i.total, i.currency)}
                      </td>
                      <td className="num hidden px-5 py-3 text-right whitespace-nowrap text-muted md:table-cell">
                        {i.status === 'issued' ? formatMoney(i.balance, i.currency) : '—'}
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
            pathname="/invoices"
            params={{
              q: f.q || undefined,
              estado: f.estado === 'all' ? undefined : f.estado,
              por: f.por === 25 ? undefined : String(f.por),
            }}
            page={page.page}
            pageSize={page.page_size}
            total={page.total}
            noun={['factura', 'facturas']}
          />
        )}
      </Panel>
    </div>
  )
}
