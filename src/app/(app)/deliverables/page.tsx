import { ExternalLink, ListChecks } from 'lucide-react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { ListFilters } from '@/components/invoices/invoice-filters'
import { Badge } from '@/components/ui/badge'
import { EmptyState } from '@/components/ui/empty-state'
import { Pagination } from '@/components/ui/pagination'
import { Panel, PanelHeader } from '@/components/ui/panel'
import { SERVICE_UNIT_LABEL } from '@/lib/catalog'
import { servicePeriodLabel } from '@/lib/invoice-document'
import { can } from '@/lib/permissions'
import { invoiceListParamsSchema } from '@/lib/schemas'
import { listDeliverables } from '@/server/queries'
import { requireAppContext } from '@/server/session'

export const metadata: Metadata = { title: 'Entregables' }

type SearchParams = Promise<Record<string, string | string[] | undefined>>

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)

/** El trabajo facturado o por facturar, sin un solo importe: es la vista del equipo. */
export default async function DeliverablesPage({ searchParams }: { searchParams: SearchParams }) {
  const { org, businesses, scope } = await requireAppContext()
  const readable = businesses.filter((b) => can(b.permissions, 'invoices.read_deliverables'))
  if (readable.length === 0) notFound()

  const raw = await searchParams
  const f = invoiceListParamsSchema.parse(Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, first(v)])))
  const scoped = scope && readable.some((b) => b.id === scope.id) ? scope : null

  const page = await listDeliverables({
    organizationId: org.id,
    businessId: scoped?.id,
    q: f.q,
    page: f.pagina,
    pageSize: f.por,
  })
  const byId = new Map(businesses.map((b) => [b.id, b]))

  return (
    <Panel>
      <PanelHeader
        icon={<ListChecks />}
        title="Entregables"
        description={scoped ? `Trabajo de ${scoped.name}` : 'Trabajo de tus negocios, sin importes'}
      />
      <Suspense>
        <ListFilters label="Buscar entregables" placeholder="Buscar por cliente, servicio o descripción" />
      </Suspense>

      {page.items.length === 0 ? (
        <EmptyState
          icon={<ListChecks />}
          title={f.q ? 'Ningún entregable coincide' : 'Sin entregables todavía'}
          description={f.q ? 'Prueba con otra búsqueda.' : 'Las líneas de servicio de las facturas aparecerán aquí.'}
          className="border-t border-border"
        />
      ) : (
        <ul className="border-t border-border">
          {page.items.map((d) => {
            const business = byId.get(d.business_id)
            const period = servicePeriodLabel(d.service_period_start, d.service_period_end)
            return (
              <li
                key={d.id}
                className="flex flex-wrap items-start gap-x-4 gap-y-2 border-b border-border px-5 py-3.5 last:border-0"
              >
                <div className="min-w-0 flex-1 basis-64">
                  <p className="text-[13px] font-medium whitespace-pre-wrap text-fg">{d.description}</p>
                  <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
                    <span aria-hidden className="size-2 rounded-full" style={{ background: business?.accent }} />
                    <span className="sr-only">{business?.name}</span>
                    <span>{d.client_name}</span>
                    {d.end_client_name && <span>· {d.end_client_name}</span>}
                    {d.service_name && <span>· {d.service_name}</span>}
                  </p>
                </div>
                <p className="num text-xs text-muted">
                  {d.quantity} {d.unit ? SERVICE_UNIT_LABEL[d.unit].toLowerCase() : ''}
                  <span className="block text-subtle">{period ?? 'Sin período'}</span>
                </p>
                <div className="flex items-center gap-2">
                  <Badge>{d.invoice_number ?? 'Borrador'}</Badge>
                  {d.drive_url && (
                    <a
                      href={d.drive_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
                    >
                      Entrega <ExternalLink className="size-3.5" aria-hidden />
                      <span className="sr-only">(se abre en otra pestaña)</span>
                    </a>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}
      {(page.total > 0 || f.pagina > 1) && (
        <Pagination
          pathname="/deliverables"
          params={{ q: f.q || undefined, por: f.por === 25 ? undefined : String(f.por) }}
          page={page.page}
          pageSize={page.page_size}
          total={page.total}
          noun={['entregable', 'entregables']}
        />
      )}
    </Panel>
  )
}
