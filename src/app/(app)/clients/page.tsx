import { Contact, X } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { ClientFormDialog } from '@/components/clients/client-form-dialog'
import { ClientTypeBadge } from '@/components/clients/client-type-badge'
import { UrlFilters } from '@/components/forms/url-filters'
import { Badge } from '@/components/ui/badge'
import { EmptyState } from '@/components/ui/empty-state'
import { Pagination } from '@/components/ui/pagination'
import { Panel, PanelHeader } from '@/components/ui/panel'
import { CLIENT_TYPE_LABEL, CLIENT_TYPES } from '@/lib/catalog'
import { formatMoney } from '@/lib/format'
import { can } from '@/lib/permissions'
import { clientListParamsSchema } from '@/lib/schemas'
import { getClient, getDebtors, listClients } from '@/server/queries'
import { requireAppContext } from '@/server/session'
import type { Debtor } from '@/server/types'

export const metadata: Metadata = { title: 'Clientes' }

type SearchParams = Promise<Record<string, string | string[] | undefined>>

const TYPES = [['', 'Todos'], ...CLIENT_TYPES.map((t) => [t, CLIENT_TYPE_LABEL[t]] as const)] as const
const STATUS = [
  ['active', 'Activos'],
  ['archived', 'Archivados'],
  ['all', 'Activos y archivados'],
] as const
const ORDER = [
  ['name', 'A–Z'],
  ['recent', 'Recientes'],
] as const

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)

export default async function ClientsPage({ searchParams }: { searchParams: SearchParams }) {
  const { org, businesses, scope } = await requireAppContext()
  const readable = businesses.filter((b) => can(b.permissions, 'clients.read_basic'))
  if (readable.length === 0) notFound()

  const raw = await searchParams
  const f = clientListParamsSchema.parse(Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, first(v)])))
  // El alcance del selector solo filtra si el usuario puede ver clientes en ese negocio.
  const scoped = scope && readable.some((b) => b.id === scope.id) ? scope : null

  // El saldo lo ve quien puede ver los reportes; la cifra es la misma de «Quién te debe».
  const money = businesses.some((b) => can(b.permissions, 'analytics.read') && (!scoped || b.id === scoped.id))
  const [page, agency, debtors] = await Promise.all([
    listClients({
      organizationId: org.id,
      businessId: scoped?.id,
      q: f.q,
      clientType: f.tipo,
      status: f.estado,
      agencyId: f.agencia,
      sort: f.orden,
      page: f.pagina,
      pageSize: f.por,
    }),
    f.agencia ? getClient(f.agencia) : null,
    money
      ? getDebtors({ organization_id: org.id, business_id: scoped?.id ?? null, currency: org.reporting_currency })
      : [],
  ])

  const writable = businesses
    .filter((b) => b.active && can(b.permissions, 'clients.write'))
    .map((b) => ({ id: b.id, name: b.name, accent: b.accent }))
  const owed = new Map(debtors.map((d) => [d.id, d]))
  const filtered = !!(f.q || f.tipo || f.estado !== 'active' || f.agencia)
  const showBusinesses = !scoped && readable.length > 1

  const currentParams = {
    q: f.q || undefined,
    tipo: f.tipo,
    estado: f.estado === 'active' ? undefined : f.estado,
    orden: f.orden === 'name' ? undefined : f.orden,
    por: f.por === 25 ? undefined : String(f.por),
    agencia: f.agencia,
  }

  return (
    <Panel>
      <PanelHeader
        icon={<Contact />}
        title="Clientes"
        description={scoped ? `Clientes de ${scoped.name}` : `Todos los negocios de ${org.name}`}
        actions={
          writable.length > 0 && (
            <Suspense>
              <ClientFormDialog orgId={org.id} writable={writable} defaultBusinessId={scoped?.id} />
            </Suspense>
          )
        }
      />
      <Suspense>
        <UrlFilters
          label="Buscar clientes"
          placeholder="Buscar por nombre, correo o RTN"
          chips={{ param: 'tipo', label: 'Tipo', options: TYPES }}
          selects={[
            { param: 'estado', label: 'Estado', options: STATUS },
            { param: 'orden', label: 'Orden', options: ORDER },
          ]}
        />
      </Suspense>
      {f.agencia && (
        <div className="px-5 pb-3">
          <Link
            href={`/clients${f.q ? `?q=${encodeURIComponent(f.q)}` : ''}`}
            className="inline-flex items-center gap-1.5 rounded-[10px] border border-violet/30 bg-violet-soft px-2.5 py-1 text-xs text-violet hover:brightness-110"
          >
            Clientes finales de {agency?.name ?? 'la agencia'}
            <X className="size-3.5" aria-label="Quitar filtro" />
          </Link>
        </div>
      )}

      {page.items.length === 0 ? (
        <EmptyState
          icon={<Contact />}
          title={filtered ? 'Ningún cliente coincide' : 'Sin clientes todavía'}
          description={
            filtered
              ? 'Prueba con otro nombre o quita algún filtro.'
              : writable.length > 0
                ? 'Crea el primero con «Nuevo cliente». Si trabaja con varios negocios, márcalos todos en la misma ficha.'
                : 'Cuando haya clientes en tus negocios aparecerán aquí.'
          }
          className="border-t border-border"
        />
      ) : (
        <div className="overflow-x-auto border-t border-border">
          <table className="w-full text-left text-[13px]">
            <caption className="sr-only">Clientes</caption>
            <thead className="text-xs text-subtle">
              <tr className="border-b border-border">
                <th scope="col" className="px-5 py-2.5 font-medium">
                  Cliente
                </th>
                <th scope="col" className="hidden px-3 py-2.5 font-medium md:table-cell">
                  Contacto
                </th>
                <th scope="col" className="hidden px-3 py-2.5 font-medium lg:table-cell">
                  Relación
                </th>
                {showBusinesses && (
                  <th scope="col" className="hidden px-3 py-2.5 font-medium sm:table-cell">
                    Negocios
                  </th>
                )}
                {money && (
                  <th scope="col" className="px-5 py-2.5 text-right font-medium">
                    Por cobrar
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {page.items.map((c) => (
                <tr key={c.id} className="group border-b border-border last:border-0 hover:bg-surface-2/50">
                  <td className="px-5 py-2.5">
                    <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <Link href={`/clients/${c.id}`} className="font-medium text-fg group-hover:underline">
                        {c.name}
                      </Link>
                      <ClientTypeBadge type={c.client_type} />
                      {c.status === 'archived' && <Badge>Archivado</Badge>}
                    </span>
                  </td>
                  <td className="hidden max-w-[260px] px-3 py-2.5 text-muted md:table-cell">
                    {c.full ? (
                      <span className="block truncate">{c.email || c.phone || '—'}</span>
                    ) : (
                      <span className="text-subtle">—</span>
                    )}
                  </td>
                  <td className="hidden px-3 py-2.5 text-muted lg:table-cell">
                    {c.client_type === 'agency'
                      ? c.end_client_count === 0
                        ? 'Sin clientes finales'
                        : `${c.end_client_count} ${c.end_client_count === 1 ? 'cliente final' : 'clientes finales'}`
                      : c.agency_count > 0
                        ? `Vía ${c.agency_count} ${c.agency_count === 1 ? 'agencia' : 'agencias'}`
                        : 'Directo'}
                  </td>
                  {showBusinesses && (
                    <td className="hidden px-3 py-2.5 sm:table-cell">
                      <span className="flex flex-wrap gap-1.5">
                        {c.businesses.map((b) => (
                          <span key={b.id} className="inline-flex items-center gap-1.5 text-xs text-muted">
                            <span aria-hidden className="size-2 rounded-full" style={{ background: b.accent }} />
                            {b.name}
                          </span>
                        ))}
                      </span>
                    </td>
                  )}
                  {money && <Owed debt={owed.get(c.id)} currency={org.reporting_currency} />}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {(page.total > 0 || f.pagina > 1) && (
        <Pagination
          pathname="/clients"
          params={currentParams}
          page={page.page}
          pageSize={page.page_size}
          total={page.total}
          noun={['cliente', 'clientes']}
        />
      )}
    </Panel>
  )
}

function Owed({ debt, currency }: { debt: Debtor | undefined; currency: string }) {
  if (!debt) return <td className="px-5 py-2.5 text-right text-subtle">—</td>
  const amounts = debt.invoices.reduce((m, i) => m.add(i.currency), new Set<string>())
  return (
    <td className="num px-5 py-2.5 text-right whitespace-nowrap">
      <span className="font-medium text-fg">{formatMoney(debt.amount, currency)}</span>
      <span className={`block text-xs ${debt.days > 0 ? 'text-danger' : 'text-muted'}`}>
        {debt.missing > 0
          ? `${debt.missing} sin tasa`
          : debt.days > 0
            ? `${debt.days} días`
            : amounts.size > 1 || !amounts.has(currency)
              ? `en ${[...amounts].join(', ')}`
              : 'Por vencer'}
      </span>
    </td>
  )
}
