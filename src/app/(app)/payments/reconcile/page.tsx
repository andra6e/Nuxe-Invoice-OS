import { ChevronLeft, Scale } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { Pagination } from '@/components/ui/pagination'
import { Panel, PanelHeader } from '@/components/ui/panel'
import { formatDate, formatMoney } from '@/lib/format'
import { can } from '@/lib/permissions'
import { paymentListParamsSchema } from '@/lib/schemas'
import { listOpenInvoices, listPayments } from '@/server/queries'
import { requireAppContext } from '@/server/session'
import type { OpenInvoice } from '@/server/types'

export const metadata: Metadata = { title: 'Conciliación' }

type SearchParams = Promise<Record<string, string | string[] | undefined>>

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)

/** Saldo abierto por moneda (las monedas nunca se suman entre sí). */
function balances(invoices: OpenInvoice[]) {
  const by = new Map<string, number>()
  for (const i of invoices) by.set(i.currency, (by.get(i.currency) ?? 0) + Number(i.balance))
  return [...by.entries()].map(([currency, total]) => formatMoney(total, currency)).join(' · ')
}

export default async function ReconcilePage({ searchParams }: { searchParams: SearchParams }) {
  const { org, businesses, scope } = await requireAppContext()
  const allowed = businesses.filter((b) => can(b.permissions, 'payments.allocate'))
  if (allowed.length === 0) notFound()

  const raw = await searchParams
  const f = paymentListParamsSchema.parse(Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, first(v)])))
  const scoped = scope && allowed.some((b) => b.id === scope.id) ? scope : null
  const allowedIds = new Set(allowed.map((b) => b.id))

  const page = await listPayments({
    organizationId: org.id,
    businessId: scoped?.id,
    status: 'unallocated',
    page: f.pagina,
    pageSize: f.por,
  })
  // Solo los negocios donde se puede asignar; las facturas abiertas de cada cliente, una vez por par.
  const items = page.items.filter((p) => allowedIds.has(p.business_id))
  const pairs = [...new Set(items.map((p) => `${p.business_id}|${p.client_id}`))]
  const open = new Map(
    await Promise.all(
      pairs.map(async (k) => {
        const [b, c] = k.split('|') as [string, string]
        return [k, await listOpenInvoices(b, c)] as const
      }),
    ),
  )
  const byId = new Map(businesses.map((b) => [b.id, b]))

  return (
    <div className="space-y-4">
      <Link href="/payments" className="inline-flex items-center gap-1 text-[13px] text-muted hover:text-fg">
        <ChevronLeft className="size-4" aria-hidden /> Pagos
      </Link>
      <Panel>
        <PanelHeader
          icon={<Scale />}
          title="Conciliación"
          description="Cobros con dinero sin asignar y las facturas abiertas del mismo cliente."
        />
        {items.length === 0 ? (
          <EmptyState
            icon={<Scale />}
            title="Todo conciliado"
            description="No hay cobros con saldo a favor sin asignar."
            className="border-t border-border"
          />
        ) : (
          <ul className="border-t border-border">
            {items.map((p) => {
              const invoices = open.get(`${p.business_id}|${p.client_id}`) ?? []
              const business = byId.get(p.business_id)
              return (
                <li
                  key={p.id}
                  className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-border px-5 py-3.5 last:border-0"
                >
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-2 text-[13px] font-medium text-fg">
                      <span aria-hidden className="size-2 rounded-full" style={{ background: business?.accent }} />
                      <Link href={`/payments/${p.id}`} className="truncate hover:underline">
                        {p.client_name}
                      </Link>
                      <span className="sr-only">{business?.name}</span>
                    </p>
                    <p className="num mt-0.5 text-xs text-muted">
                      Cobro {p.payment_date ? `del ${formatDate(p.payment_date)}` : 'sin fecha'} por{' '}
                      {formatMoney(p.amount, p.currency)}
                      {p.reference ? ` · ${p.reference}` : ''}
                    </p>
                  </div>
                  <div className="text-right text-[13px]">
                    <p className="num font-semibold text-expense">{formatMoney(p.unallocated, p.currency)}</p>
                    <p className="text-xs text-muted">
                      {invoices.length === 0
                        ? 'Sin facturas abiertas'
                        : `${invoices.length} ${invoices.length === 1 ? 'factura abierta' : 'facturas abiertas'} · ${balances(invoices)}`}
                    </p>
                  </div>
                  <Button asChild size="sm" variant={invoices.length > 0 ? 'primary' : 'secondary'}>
                    <Link href={`/payments/${p.id}${invoices.length > 0 ? '?asignar=1' : ''}`}>
                      {invoices.length > 0 ? 'Aplicar' : 'Ver'}
                    </Link>
                  </Button>
                </li>
              )
            })}
          </ul>
        )}
        {(page.total > 0 || f.pagina > 1) && (
          <Pagination
            pathname="/payments/reconcile"
            params={{ por: f.por === 25 ? undefined : String(f.por) }}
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
