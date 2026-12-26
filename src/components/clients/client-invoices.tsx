import { Plus, Receipt } from 'lucide-react'
import Link from 'next/link'
import { InvoiceStatusBadge } from '@/components/invoices/invoice-status'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { Panel, PanelHeader } from '@/components/ui/panel'
import { formatDate, formatMoney } from '@/lib/format'
import { listInvoices } from '@/server/queries'
import type { ClientDetail, InvoiceListItem } from '@/server/types'

/**
 * Facturas del cliente en los negocios que el usuario puede ver: las que se le cobran a él y,
 * si trabaja a través de una agencia, las que incluyen trabajo suyo.
 */
export async function ClientInvoices({ orgId, client }: { orgId: string; client: ClientDetail }) {
  const [billed, asEndClient] = await Promise.all([
    listInvoices({ organizationId: orgId, clientId: client.id, pageSize: 10 }),
    client.agencies.length > 0 ? listInvoices({ organizationId: orgId, endClientId: client.id, pageSize: 10 }) : null,
  ])

  return (
    <>
      <Panel>
        <PanelHeader
          icon={<Receipt />}
          title="Facturas"
          description={
            billed.summary.length > 0
              ? `Por cobrar: ${billed.summary.map((s) => formatMoney(s.receivable, s.currency)).join(' · ')}`
              : 'Facturas emitidas a este cliente.'
          }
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
          <EmptyState
            icon={<Receipt />}
            title="Sin facturas"
            description="Todavía no se le ha facturado a este cliente."
            className="border-t border-border"
          />
        ) : (
          <Rows items={billed.items} />
        )}
        {billed.total > billed.items.length && (
          <p className="border-t border-border px-5 py-3 text-xs text-subtle">
            Se muestran {billed.items.length} de {billed.total}. El resto está en Facturas.
          </p>
        )}
      </Panel>
      {asEndClient && asEndClient.items.length > 0 && (
        <Panel>
          <PanelHeader
            icon={<Receipt />}
            title="Trabajo facturado a través de agencias"
            description="El importe es el de toda la factura de la agencia."
          />
          <Rows items={asEndClient.items} showClient />
        </Panel>
      )}
    </>
  )
}

function Rows({ items, showClient }: { items: InvoiceListItem[]; showClient?: boolean }) {
  return (
    <ul className="border-t border-border">
      {items.map((i) => (
        <li key={i.id} className="border-b border-border last:border-0">
          <Link
            href={`/invoices/${i.id}`}
            className="flex items-center gap-3 px-5 py-3 text-[13px] hover:bg-surface-2/50"
          >
            <span className="min-w-0 flex-1">
              <span className="num block font-medium text-fg">{i.number ?? 'Borrador'}</span>
              <span className="block truncate text-xs text-subtle">
                {showClient ? `${i.client_name} · ` : ''}
                {formatDate(i.issue_date)}
              </span>
            </span>
            <InvoiceStatusBadge status={i.status} overdue={i.overdue} paid={i.paid} balance={i.balance} />
            <span className="num w-28 text-right whitespace-nowrap text-fg">{formatMoney(i.total, i.currency)}</span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
