import { FileText } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { InvoiceStatusBadge } from '@/components/invoices/invoice-status'
import { FilterLinks } from '@/components/portal/filter-links'
import { EmptyState } from '@/components/ui/empty-state'
import { Pagination } from '@/components/ui/pagination'
import { Panel, PanelHeader } from '@/components/ui/panel'
import { formatDate, formatMoney } from '@/lib/format'
import { portalHref, portalParams, type PortalSearch } from '@/lib/portal'
import { getPortalInvoices } from '@/server/portal'
import { requirePortal } from '@/server/session'

export const metadata: Metadata = { title: 'Facturas' }

const STATUS = [
  ['all', 'Todas'],
  ['pending', 'Por pagar'],
  ['overdue', 'Vencidas'],
  ['paid', 'Pagadas'],
] as const

export default async function PortalHome({ searchParams }: { searchParams: Promise<PortalSearch> }) {
  await requirePortal()
  const f = portalParams(await searchParams)
  const data = await getPortalInvoices({ status: f.estado, client_id: f.cliente, page: f.pagina })
  const current = { cliente: f.cliente, estado: f.estado === 'all' ? undefined : f.estado }
  const several = data.clients.length > 1

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-fg">
          {several ? 'Tus facturas' : data.clients[0]?.name}
        </h1>
        <p className="mt-1 text-[13px] text-muted">Facturas emitidas por {data.organization}</p>
      </div>

      {several && (
        <FilterLinks
          label="Cliente"
          options={[{ id: undefined, name: 'Todos' }, ...data.clients].map((c) => ({
            label: c.name,
            href: portalHref('/portal', { ...current, cliente: c.id }),
            active: f.cliente === c.id,
          }))}
        />
      )}

      {data.summary.length > 0 && (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2" aria-label="Saldo por negocio y moneda">
          {data.summary.map((s) => (
            <li
              key={`${s.business}-${s.currency}`}
              className="rounded-[16px] border border-border bg-surface px-5 py-4"
            >
              <p className="flex items-center gap-2 text-xs text-muted">
                <span aria-hidden className="size-2 rounded-full" style={{ background: s.accent }} />
                <span className="truncate">
                  {s.business} · {s.currency}
                </span>
              </p>
              <p className="num mt-2 text-2xl font-semibold tracking-tight text-fg">
                {formatMoney(s.balance, s.currency)}
              </p>
              <p className="mt-0.5 text-xs text-muted">
                {s.pending_count === 0
                  ? 'Todo pagado'
                  : `Por pagar en ${s.pending_count} ${s.pending_count === 1 ? 'factura' : 'facturas'}`}
                {Number(s.overdue) > 0 && (
                  <span className="text-danger">
                    {' '}
                    · <span className="num">{formatMoney(s.overdue, s.currency)}</span> vencido
                  </span>
                )}
              </p>
              <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1 border-t border-border pt-3 text-xs">
                <div className="flex gap-1.5">
                  <dt className="text-subtle">Facturado</dt>
                  <dd className="num text-fg">{formatMoney(s.billed, s.currency)}</dd>
                </div>
                <div className="flex gap-1.5">
                  <dt className="text-subtle">Pagado</dt>
                  <dd className="num text-fg">{formatMoney(s.paid, s.currency)}</dd>
                </div>
              </dl>
            </li>
          ))}
        </ul>
      )}

      <Panel>
        <PanelHeader icon={<FileText />} title="Facturas" />
        <div className="px-5 pb-3">
          <FilterLinks
            label="Estado"
            options={STATUS.map(([value, label]) => ({
              label,
              href: portalHref('/portal', { ...current, estado: value === 'all' ? undefined : value }),
              active: f.estado === value,
            }))}
          />
        </div>
        {data.items.length === 0 ? (
          <EmptyState
            icon={<FileText />}
            title={f.estado === 'all' ? 'Sin facturas todavía' : 'Ninguna factura en este estado'}
            description={
              f.estado === 'all' ? 'Cuando te emitan una factura aparecerá aquí.' : 'Prueba con otro estado.'
            }
            className="border-t border-border"
          />
        ) : (
          <ul className="border-t border-border">
            {data.items.map((i) => (
              <li key={i.id} className="border-b border-border last:border-0">
                <Link
                  href={`/portal/invoices/${i.id}`}
                  className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3.5 text-[13px] hover:bg-surface-2/50"
                >
                  <span className="min-w-0 flex-1 basis-44">
                    <span className="flex items-center gap-2 font-medium text-fg">
                      <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ background: i.accent }} />
                      <span className="num">{i.number}</span>
                      <span className="truncate font-normal text-muted">{i.business}</span>
                    </span>
                    <span className="mt-0.5 block text-xs text-subtle">
                      {several && !f.cliente ? `${i.client} · ` : ''}
                      {formatDate(i.issue_date)}
                      {i.due_date && ` · vence ${formatDate(i.due_date)}`}
                    </span>
                  </span>
                  <InvoiceStatusBadge status={i.status} overdue={i.overdue} paid={i.paid} balance={i.balance} />
                  <span className="ml-auto text-right sm:w-36">
                    <span className="num block whitespace-nowrap text-fg">{formatMoney(i.total, i.currency)}</span>
                    {Number(i.balance) > 0 && Number(i.paid) > 0 && (
                      <span className="num block text-xs whitespace-nowrap text-muted">
                        Falta {formatMoney(i.balance, i.currency)}
                      </span>
                    )}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        {data.total > data.page_size && (
          <Pagination
            pathname="/portal"
            params={current}
            page={data.page}
            pageSize={data.page_size}
            total={data.total}
            sizes={[]}
            noun={['factura', 'facturas']}
          />
        )}
      </Panel>
    </div>
  )
}
