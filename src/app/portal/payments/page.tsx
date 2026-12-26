import { HandCoins } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { EmptyState } from '@/components/ui/empty-state'
import { Pagination } from '@/components/ui/pagination'
import { Panel, PanelHeader } from '@/components/ui/panel'
import { formatDate, formatMoney } from '@/lib/format'
import { portalParams, type PortalSearch } from '@/lib/portal'
import { getPortalPayments } from '@/server/portal'
import { requirePortal } from '@/server/session'

export const metadata: Metadata = { title: 'Pagos' }

export default async function PortalPaymentsPage({ searchParams }: { searchParams: Promise<PortalSearch> }) {
  await requirePortal()
  const data = await getPortalPayments({ page: portalParams(await searchParams).pagina })
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold tracking-tight text-fg">Tus pagos</h1>
      <Panel>
        <PanelHeader
          icon={<HandCoins />}
          title="Historial"
          description="Lo que ya se aplicó a cada una de tus facturas."
        />
        {data.items.length === 0 ? (
          <EmptyState
            icon={<HandCoins />}
            title="Sin pagos registrados"
            description="Cuando se registre un pago tuyo aparecerá aquí."
            className="border-t border-border"
          />
        ) : (
          <ul className="border-t border-border">
            {data.items.map((p, n) => (
              <li key={n} className="border-b border-border last:border-0">
                <Link
                  href={`/portal/invoices/${p.invoice_id}`}
                  className="flex items-center gap-4 px-5 py-3.5 text-[13px] hover:bg-surface-2/50"
                >
                  <span className="min-w-0 flex-1">
                    <span className="num block font-medium text-fg">{formatDate(p.date, 'Sin fecha')}</span>
                    <span className="mt-0.5 block truncate text-xs text-subtle">
                      Factura <span className="num">{p.invoice_number}</span> · {p.business}
                    </span>
                  </span>
                  <span className="num whitespace-nowrap text-fg">{formatMoney(p.amount, p.currency)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        {data.total > data.page_size && (
          <Pagination
            pathname="/portal/payments"
            params={{}}
            page={data.page}
            pageSize={data.page_size}
            total={data.total}
            sizes={[]}
            noun={['pago', 'pagos']}
          />
        )}
      </Panel>
    </div>
  )
}
