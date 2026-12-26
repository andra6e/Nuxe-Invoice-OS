import { ExternalLink, Link2, Plus, Receipt } from 'lucide-react'
import Link from 'next/link'
import { InvoiceStatusBadge } from '@/components/invoices/invoice-status'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { Panel, PanelHeader } from '@/components/ui/panel'
import { StatStrip } from '@/components/ui/stat-strip'
import { formatDate, formatMoney } from '@/lib/format'
import { shortRange } from '@/lib/period'
import { listDeliverables, listInvoices } from '@/server/queries'
import type { ClientDetail, InvoiceListItem } from '@/server/types'

/**
 * Historial del cliente en los negocios que el usuario puede ver: lo que se le cobra a él y, si trabaja a través de una
 * agencia, las facturas que incluyen trabajo suyo.
 */
export async function ClientInvoices({ orgId, client }: { orgId: string; client: ClientDetail }) {
  const [billed, asEndClient] = await Promise.all([
    listInvoices({ organizationId: orgId, clientId: client.id, pageSize: 10 }),
    client.agencies.length > 0 ? listInvoices({ organizationId: orgId, endClientId: client.id, pageSize: 10 }) : null,
  ])
  const drafts = billed.totals.filter((t) => t.draft_count > 0)

  return (
    <>
      {billed.totals.length > 0 && (
        <StatStrip
          stats={[
            {
              label: 'Facturado',
              amounts: billed.totals.map((t) => ({ value: t.issued, currency: t.currency })),
              hint:
                drafts.length > 0 && `${drafts.map((t) => formatMoney(t.drafts, t.currency)).join(' · ')} sin enviar`,
            },
            { label: 'Cobrado', amounts: billed.totals.map((t) => ({ value: t.paid, currency: t.currency })) },
            {
              label: 'Por cobrar',
              amounts: billed.totals.map((t) => ({ value: t.balance, currency: t.currency })),
              tone: billed.summary.some((s) => Number(s.overdue) > 0) ? 'text-danger' : undefined,
            },
          ]}
        />
      )}
      <Panel>
        <PanelHeader
          icon={<Receipt />}
          title="Facturas"
          actions={
            client.status !== 'archived' && (
              <Button asChild size="sm">
                <Link href={`/invoices/new?cliente=${client.id}`}>
                  <Plus /> Factura
                </Link>
              </Button>
            )
          }
        />
        {billed.items.length === 0 ? (
          <EmptyState icon={<Receipt />} title="Sin facturas todavía" className="border-t border-border" />
        ) : (
          <Rows items={billed.items} />
        )}
        {billed.total > billed.items.length && (
          <p className="border-t border-border px-5 py-3 text-[13px]">
            <Link
              href={`/invoices?periodo=todo&q=${encodeURIComponent(client.name)}`}
              className="font-medium text-accent hover:underline"
            >
              Ver las {billed.total}
            </Link>
          </p>
        )}
      </Panel>
      {asEndClient && asEndClient.items.length > 0 && (
        <Panel>
          <PanelHeader
            icon={<Receipt />}
            title="A través de agencias"
            description="El importe es el de toda la factura de la agencia."
          />
          <Rows items={asEndClient.items} showClient />
        </Panel>
      )}
    </>
  )
}

/** Trabajo entregado, con el enlace de cada línea. No lleva importes: también lo ve el equipo. */
export async function ClientDeliveries({
  orgId,
  client,
  openInvoices,
}: {
  orgId: string
  client: ClientDetail
  openInvoices: boolean
}) {
  const work = await listDeliverables({ organizationId: orgId, clientId: client.id, withLink: true, pageSize: 10 })
  if (work.items.length === 0) return null
  return (
    <Panel>
      <PanelHeader
        icon={<Link2 />}
        title="Entregas"
        description={
          work.total > work.items.length ? `Las ${work.items.length} más recientes de ${work.total}` : undefined
        }
      />
      <ul className="border-t border-border">
        {work.items.map((d) => {
          const number = d.invoice_number ?? 'Sin enviar'
          return (
            <li
              key={d.id}
              className="flex items-center gap-3 border-b border-border px-5 py-2.5 text-[13px] last:border-0"
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate text-fg">{d.description}</span>
                <span className="num block truncate text-xs text-muted">
                  {openInvoices ? (
                    <Link href={`/invoices/${d.invoice_id}`} className="hover:text-fg hover:underline">
                      {number}
                    </Link>
                  ) : (
                    number
                  )}
                  {[
                    d.client_name === client.name ? d.end_client_name : d.client_name,
                    shortRange(d.service_period_start, d.service_period_end),
                  ]
                    .filter(Boolean)
                    .map((x) => ` · ${x}`)}
                </span>
              </span>
              <a
                href={d.drive_url!}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-accent hover:underline"
              >
                Abrir <ExternalLink className="size-3.5" aria-hidden />
                <span className="sr-only">{d.description} (en otra pestaña)</span>
              </a>
            </li>
          )
        })}
      </ul>
    </Panel>
  )
}

function Rows({ items, showClient }: { items: InvoiceListItem[]; showClient?: boolean }) {
  return (
    <ul className="border-t border-border">
      {items.map((i) => {
        const debt = i.status === 'issued' && Number(i.balance) > 0 && Number(i.paid) > 0
        return (
          <li key={i.id} className="border-b border-border last:border-0">
            <Link
              href={`/invoices/${i.id}`}
              className="flex items-center gap-3 px-5 py-2.5 text-[13px] transition-colors hover:bg-surface-2/50"
            >
              <span className="min-w-0 flex-1">
                <span className={`num block ${i.number ? 'font-medium text-fg' : 'text-muted'}`}>
                  {i.number ?? 'Sin número'}
                </span>
                <span className="block truncate text-xs text-muted">
                  {showClient ? `${i.client_name} · ` : ''}
                  {formatDate(i.issue_date, 'Sin fecha')}
                </span>
              </span>
              <InvoiceStatusBadge status={i.status} overdue={i.overdue} paid={i.paid} balance={i.balance} />
              <span className="num w-28 text-right whitespace-nowrap text-fg">
                {formatMoney(i.total, i.currency)}
                {debt && <span className="block text-xs text-muted">Debe {formatMoney(i.balance, i.currency)}</span>}
              </span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
