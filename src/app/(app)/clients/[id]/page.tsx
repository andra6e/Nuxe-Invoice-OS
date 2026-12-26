import { Building, ChevronLeft, FileText, Mail, MapPin, Phone, Lock, Globe2, Hash } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { z } from 'zod'
import { AgencyLinks } from '@/components/clients/agency-links'
import { ClientAccessPanel } from '@/components/clients/client-access'
import { ClientBillingPanel } from '@/components/clients/client-billing'
import { ClientFormDialog } from '@/components/clients/client-form-dialog'
import { ClientDeliveries, ClientInvoices } from '@/components/clients/client-invoices'
import { ClientTypeBadge } from '@/components/clients/client-type-badge'
import { Badge } from '@/components/ui/badge'
import { EmptyState } from '@/components/ui/empty-state'
import { Panel, PanelHeader } from '@/components/ui/panel'
import { countryName } from '@/lib/catalog'
import { formatDateTime } from '@/lib/format'
import { can } from '@/lib/permissions'
import { getClient, getClientAccess, getClientBilling } from '@/server/queries'
import { requireAppContext } from '@/server/session'

export const metadata: Metadata = { title: 'Cliente' }

export default async function ClientPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  // Un id mal formado, inexistente o sin acceso responde igual: no se revela qué clientes hay.
  if (!z.uuid().safeParse(id).success) notFound()
  const [{ org, businesses }, client, billing] = await Promise.all([
    requireAppContext(),
    getClient(id),
    getClientBilling(id),
  ])
  if (!client || client.organization_id !== org.id) notFound()

  const access = can(org.permissions, 'members.manage') ? await getClientAccess(client.id) : null

  const writable = businesses
    .filter((b) => b.active && can(b.permissions, 'clients.write'))
    .map((b) => ({ id: b.id, name: b.name, accent: b.accent }))

  const invoiceBusinesses = businesses.filter(
    (b) => can(b.permissions, 'invoices.read') && can(b.permissions, 'invoices.read_amounts'),
  )

  const canSeeWork = businesses.some((b) => can(b.permissions, 'invoices.read_deliverables'))
  const history = invoiceBusinesses.length > 0 || canSeeWork

  const details: { icon: React.ReactNode; label: string; value: React.ReactNode }[] = client.full
    ? [
        {
          icon: <Mail />,
          label: 'Correo',
          value: client.email ? (
            <a href={`mailto:${client.email}`} className="text-accent hover:underline">
              {client.email}
            </a>
          ) : null,
        },
        {
          icon: <Phone />,
          label: 'Teléfono',
          value: client.phone ? (
            <a href={`tel:${client.phone.replace(/[^\d+]/g, '')}`} className="hover:underline">
              {client.phone}
            </a>
          ) : null,
        },
        { icon: <Globe2 />, label: 'País', value: countryName(client.country) },
        { icon: <Hash />, label: 'Identificador fiscal', value: client.tax_id },
        { icon: <MapPin />, label: 'Dirección', value: client.address },
      ]
    : []

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <Link href="/clients" className="inline-flex items-center gap-1 text-[13px] text-muted hover:text-fg">
        <ChevronLeft className="size-4" aria-hidden /> Clientes
      </Link>

      <Panel className="panel-tint">
        <div className="flex flex-wrap items-start gap-4 px-5 py-5">
          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-semibold tracking-tight text-fg">{client.name}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <ClientTypeBadge type={client.client_type} />
              {client.status === 'archived' && <Badge>Archivado</Badge>}
              {client.businesses.map((b) => (
                <span
                  key={b.id}
                  className="inline-flex items-center gap-1.5 rounded-md border border-border px-2 py-0.5 text-xs text-muted"
                >
                  <span aria-hidden className="size-2 rounded-full" style={{ background: b.accent }} />
                  {b.name}
                </span>
              ))}
            </div>
            <p className="mt-2 text-xs text-subtle">Alta {formatDateTime(client.created_at, org.timezone)}</p>
          </div>
          {client.can_edit && client.full && (
            <Suspense>
              <ClientFormDialog orgId={org.id} writable={writable} client={client} />
            </Suspense>
          )}
        </div>
      </Panel>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        {history && (
          <div className="space-y-4">
            {invoiceBusinesses.length > 0 && <ClientInvoices orgId={org.id} client={client} />}
            {canSeeWork && (
              <ClientDeliveries orgId={org.id} client={client} openInvoices={invoiceBusinesses.length > 0} />
            )}
          </div>
        )}
        <div className="space-y-4">
          <Panel>
            <PanelHeader icon={<Building />} title="Datos" />
            {client.full ? (
              <dl className="space-y-3 border-t border-border px-5 py-4 text-[13px]">
                {details.map((d) => (
                  <div key={d.label} className="flex gap-3">
                    <dt className="flex w-36 shrink-0 items-center gap-2 text-muted [&_svg]:size-4 [&_svg]:text-subtle">
                      {d.icon}
                      {d.label}
                    </dt>
                    <dd className="min-w-0 break-words text-fg">{d.value || <span className="text-subtle">—</span>}</dd>
                  </div>
                ))}
                {client.notes && (
                  <div className="border-t border-border pt-3">
                    <dt className="mb-1 flex items-center gap-2 text-muted [&_svg]:size-4 [&_svg]:text-subtle">
                      <FileText /> Notas internas
                    </dt>
                    <dd className="whitespace-pre-wrap text-fg">{client.notes}</dd>
                  </div>
                )}
              </dl>
            ) : (
              <EmptyState
                icon={<Lock />}
                title="Solo nombre y tipo"
                description="Tu rol no incluye los datos de contacto ni las notas de los clientes."
                className="border-t border-border"
              />
            )}
          </Panel>

          {client.client_type === 'agency' && <AgencyLinks orgId={org.id} agency={client} />}
          {client.agencies.length > 0 && (
            <Panel>
              <PanelHeader
                icon={<Building />}
                title="Agencias"
                description="Agencias que facturan trabajo hecho para este cliente."
              />
              <ul className="border-t border-border">
                {client.agencies.map((a) => (
                  <li
                    key={a.id}
                    className="flex items-center gap-3 border-b border-border px-5 py-3 text-[13px] last:border-0"
                  >
                    <Link
                      href={`/clients/${a.id}`}
                      className="min-w-0 flex-1 truncate font-medium text-fg hover:underline"
                    >
                      {a.name}
                    </Link>
                    {a.link_status === 'inactive' && <Badge>Vínculo inactivo</Badge>}
                  </li>
                ))}
              </ul>
            </Panel>
          )}
          {billing.length > 0 && <ClientBillingPanel clientId={client.id} rows={billing} />}
          {access && <ClientAccessPanel client={client} access={access} timezone={org.timezone} />}
        </div>
      </div>
    </div>
  )
}
