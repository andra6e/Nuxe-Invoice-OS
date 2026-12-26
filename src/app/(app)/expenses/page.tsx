import { Plus, Receipt, Repeat, Store } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { COST_TYPE_LABEL, ExpenseStateBadge } from '@/components/expenses/expense-status'
import { GenerateRecurringButton } from '@/components/expenses/generate-button'
import { UrlFilters } from '@/components/forms/url-filters'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { Metric } from '@/components/ui/metric'
import { Pagination } from '@/components/ui/pagination'
import { Panel, PanelHeader } from '@/components/ui/panel'
import { formatDate, formatMoney } from '@/lib/format'
import { can } from '@/lib/permissions'
import { expenseListParamsSchema } from '@/lib/schemas'
import { getExpenseCategories, listExpenses, listVendors } from '@/server/queries'
import { requireAppContext } from '@/server/session'

export const metadata: Metadata = { title: 'Gastos' }

type SearchParams = Promise<Record<string, string | string[] | undefined>>

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)

const STATUS = [
  ['all', 'Todos'],
  ['unpaid', 'Por pagar'],
  ['pending', 'Sin pagos'],
  ['partial', 'Parciales'],
  ['paid', 'Pagados'],
  ['review', 'Por revisar'],
  ['void', 'Anulados'],
] as const

const TYPES = [
  ['', 'Directos y generales'],
  ['direct', 'Directos'],
  ['general', 'Generales'],
] as const

export default async function ExpensesPage({ searchParams }: { searchParams: SearchParams }) {
  const { org, businesses, scope } = await requireAppContext()
  const readable = businesses.filter((b) => can(b.permissions, 'expenses.read'))
  if (readable.length === 0) notFound()

  const raw = await searchParams
  const f = expenseListParamsSchema.parse(Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, first(v)])))
  const scoped = scope && readable.some((b) => b.id === scope.id) ? scope : null

  const [page, categories, vendors] = await Promise.all([
    listExpenses({
      organizationId: org.id,
      businessId: scoped?.id,
      status: f.estado,
      categoryId: f.categoria,
      vendorId: f.proveedor,
      costType: f.tipo,
      q: f.q,
      from: f.desde,
      to: f.hasta,
      page: f.pagina,
      pageSize: f.por,
    }),
    // Las categorías son de cada negocio: el filtro solo tiene sentido con un negocio elegido.
    scoped ? getExpenseCategories(scoped.id) : Promise.resolve([]),
    listVendors(scoped ? [scoped.id] : readable.map((b) => b.id)),
  ])

  const canWrite = readable.some((b) => b.active && can(b.permissions, 'expenses.write'))
  const filtered = !!f.q || f.estado !== 'all' || !!f.desde || !!f.hasta || !!f.categoria || !!f.proveedor || !!f.tipo
  const byId = new Map(businesses.map((b) => [b.id, b]))
  const period =
    f.desde || f.hasta
      ? `${f.desde ? formatDate(f.desde) : 'Desde el inicio'} – ${f.hasta ? formatDate(f.hasta) : 'hoy'}`
      : 'Todo el historial'
  const currencies = [...new Set([...page.summary.map((s) => s.currency), ...page.cash.map((c) => c.currency)])].sort()

  return (
    <div className="space-y-4">
      {currencies.length > 0 && (
        <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {currencies.map((cur) => {
            const s = page.summary.find((x) => x.currency === cur)
            const c = page.cash.find((x) => x.currency === cur)
            return (
              <div key={cur} className="contents">
                <Metric
                  label={`Devengado · ${cur}`}
                  value={formatMoney(s?.accrued ?? '0', cur)}
                  hint={`Por fecha del gasto · ${period}`}
                />
                <Metric
                  label={`Pendiente de pago · ${cur}`}
                  value={formatMoney(s?.pending ?? '0', cur)}
                  tone={Number(s?.pending ?? 0) > 0 ? 'warning' : undefined}
                  hint={`De esos gastos: pagado ${formatMoney(s?.paid ?? '0', cur)}`}
                />
                <Metric
                  label={`Pagado en el período · ${cur}`}
                  value={formatMoney(c?.paid ?? '0', cur)}
                  hint={`Caja: por fecha de pago · ${c?.count ?? 0} ${c?.count === 1 ? 'pago' : 'pagos'}`}
                />
              </div>
            )
          })}
        </dl>
      )}

      {page.recurring_due > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-[12px] border border-violet/30 bg-violet-soft px-4 py-3 text-[13px] text-violet">
          <Repeat className="size-4 shrink-0" aria-hidden />
          <span className="min-w-0 flex-1">
            {page.recurring_due === 1
              ? 'Una recurrencia tiene gastos por generar.'
              : `${page.recurring_due} recurrencias tienen gastos por generar.`}{' '}
            Se crean «por revisar» y no cuentan hasta que los confirmes.
          </span>
          {canWrite && <GenerateRecurringButton organizationId={org.id} businessId={scoped?.id ?? null} />}
        </div>
      )}

      <Panel>
        <PanelHeader
          icon={<Receipt />}
          title="Gastos"
          description={scoped ? `Gastos de ${scoped.name}` : `Gastos de todos los negocios de ${org.name}`}
          actions={
            <div className="flex flex-wrap gap-2">
              <Button asChild>
                <Link href="/expenses/recurring">
                  <Repeat /> Recurrentes
                </Link>
              </Button>
              <Button asChild>
                <Link href="/expenses/vendors">
                  <Store /> Proveedores
                </Link>
              </Button>
              {canWrite && (
                <Button asChild variant="primary">
                  <Link href="/expenses/new">
                    <Plus /> Nuevo gasto
                  </Link>
                </Button>
              )}
            </div>
          }
        />
        <Suspense>
          <UrlFilters
            label="Buscar gastos"
            placeholder="Buscar por descripción, proveedor o categoría"
            selects={[
              { param: 'estado', label: 'Estado', options: STATUS },
              { param: 'tipo', label: 'Tipo de costo', options: TYPES },
              ...(categories.length > 0
                ? [
                    {
                      param: 'categoria',
                      label: 'Categoría',
                      options: [
                        ['', 'Todas las categorías'] as const,
                        ...categories.map((c) => [c.id, c.name] as const),
                      ],
                    },
                  ]
                : []),
              ...(vendors.length > 0
                ? [
                    {
                      param: 'proveedor',
                      label: 'Proveedor',
                      options: [
                        ['', 'Todos los proveedores'] as const,
                        ...vendors.map((v) => [v.id, v.name] as const),
                      ],
                    },
                  ]
                : []),
            ]}
            dates="Fecha del gasto"
          />
        </Suspense>

        {page.items.length === 0 ? (
          <EmptyState
            icon={<Receipt />}
            title={filtered ? 'Ningún gasto coincide' : 'Sin gastos todavía'}
            description={filtered ? 'Prueba con otros filtros o período.' : 'Los gastos que registres aparecerán aquí.'}
            className="border-t border-border"
          />
        ) : (
          <div className="overflow-x-auto border-t border-border">
            <table className="w-full text-left text-[13px]">
              <caption className="sr-only">Gastos</caption>
              <thead className="text-xs text-subtle">
                <tr className="border-b border-border">
                  <th scope="col" className="px-5 py-2.5 font-medium">
                    Gasto
                  </th>
                  <th scope="col" className="hidden px-3 py-2.5 font-medium md:table-cell">
                    Fecha
                  </th>
                  <th scope="col" className="hidden px-3 py-2.5 font-medium lg:table-cell">
                    Categoría
                  </th>
                  <th scope="col" className="hidden px-3 py-2.5 font-medium sm:table-cell">
                    Estado
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right font-medium">
                    Importe
                  </th>
                  <th scope="col" className="hidden px-5 py-2.5 text-right font-medium md:table-cell">
                    Pendiente
                  </th>
                </tr>
              </thead>
              <tbody>
                {page.items.map((e) => {
                  const business = byId.get(e.business_id)
                  const status = <ExpenseStateBadge state={e.state} />
                  return (
                    <tr key={e.id} className="group border-b border-border last:border-0 hover:bg-surface-2/50">
                      <td className="px-5 py-3">
                        <Link href={`/expenses/${e.id}`} className="block min-w-0">
                          <span className="flex items-center gap-2 font-medium text-fg">
                            <span
                              aria-hidden
                              className="size-2 shrink-0 rounded-full"
                              style={{ background: business?.accent }}
                            />
                            <span className="max-w-[280px] truncate group-hover:underline group-hover:underline-offset-2">
                              {e.description}
                            </span>
                            {e.recurring && (
                              <Repeat className="size-3.5 shrink-0 text-subtle" aria-label="Recurrente" />
                            )}
                            <span className="sr-only">{business?.name}</span>
                          </span>
                          <span className="mt-0.5 block max-w-[300px] truncate text-muted">
                            {e.vendor_name ?? 'Sin proveedor'}
                            {e.client_name ? ` · ${e.client_name}` : ''}
                            <span className="num md:hidden"> · {formatDate(e.expense_date)}</span>
                          </span>
                        </Link>
                        <span className="mt-1 inline-block sm:hidden">{status}</span>
                      </td>
                      <td className="num hidden px-3 py-3 whitespace-nowrap text-muted md:table-cell">
                        {formatDate(e.expense_date)}
                      </td>
                      <td className="hidden px-3 py-3 lg:table-cell">
                        <span className="block max-w-[180px] truncate text-muted">{e.category_name}</span>
                        <Badge tone={e.cost_type === 'direct' ? 'accent' : 'neutral'} className="mt-1">
                          {COST_TYPE_LABEL[e.cost_type]}
                        </Badge>
                      </td>
                      <td className="hidden px-3 py-3 sm:table-cell">{status}</td>
                      <td
                        className={`num px-3 py-3 text-right whitespace-nowrap ${e.state === 'void' ? 'text-subtle line-through' : 'text-fg'}`}
                      >
                        {formatMoney(e.amount, e.currency)}
                      </td>
                      <td className="num hidden px-5 py-3 text-right whitespace-nowrap text-muted md:table-cell">
                        {Number(e.pending) > 0 ? formatMoney(e.pending, e.currency) : '—'}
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
            pathname="/expenses"
            params={{
              q: f.q || undefined,
              estado: f.estado === 'all' ? undefined : f.estado,
              tipo: f.tipo,
              categoria: f.categoria,
              proveedor: f.proveedor,
              desde: f.desde,
              hasta: f.hasta,
              por: f.por === 25 ? undefined : String(f.por),
            }}
            page={page.page}
            pageSize={page.page_size}
            total={page.total}
            noun={['gasto', 'gastos']}
          />
        )}
      </Panel>
    </div>
  )
}
