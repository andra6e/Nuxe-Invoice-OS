import { Plus, Receipt, Repeat, Store } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { COST_TYPE_LABEL, ExpenseStateBadge } from '@/components/expenses/expense-status'
import { GenerateRecurringButton } from '@/components/expenses/generate-button'
import { UrlFilters } from '@/components/forms/url-filters'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { Pagination } from '@/components/ui/pagination'
import { Panel, PanelHeader } from '@/components/ui/panel'
import { StatStrip } from '@/components/ui/stat-strip'
import { formatDate, formatMoney } from '@/lib/format'
import { can } from '@/lib/permissions'
import { resolvePeriod } from '@/lib/period'
import { expenseListParamsSchema } from '@/lib/schemas'
import { getExpenseCategories, getYears, listExpenses, listVendors } from '@/server/queries'
import { first, type RawParams } from '@/server/report-params'
import { requireAppContext } from '@/server/session'

export const metadata: Metadata = { title: 'Gastos' }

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

export default async function ExpensesPage({ searchParams }: { searchParams: Promise<RawParams> }) {
  const { org, businesses, scope } = await requireAppContext()
  const readable = businesses.filter((b) => can(b.permissions, 'expenses.read'))
  if (readable.length === 0) notFound()

  const raw = Object.fromEntries(Object.entries(await searchParams).map(([k, v]) => [k, first(v)]))
  const f = expenseListParamsSchema.parse(raw)
  const period = resolvePeriod(raw, org.today, 'todo')
  const scoped = scope && readable.some((b) => b.id === scope.id) ? scope : null

  const [page, categories, vendors, years] = await Promise.all([
    listExpenses({
      organizationId: org.id,
      businessId: scoped?.id,
      status: f.estado,
      categoryId: f.categoria,
      vendorId: f.proveedor,
      costType: f.tipo,
      q: f.q,
      from: period.from ?? undefined,
      to: period.to ?? undefined,
      page: f.pagina,
      pageSize: f.por,
    }),
    // Las categorías son de cada negocio: el filtro solo tiene sentido con un negocio elegido.
    scoped ? getExpenseCategories(scoped.id) : Promise.resolve([]),
    listVendors(scoped ? [scoped.id] : readable.map((b) => b.id)),
    getYears(org.id, org.today),
  ])

  const canWrite = readable.some((b) => b.active && can(b.permissions, 'expenses.write'))
  const filtered = !!f.q || f.estado !== 'all' || period.key !== 'todo' || !!f.categoria || !!f.proveedor || !!f.tipo
  const byId = new Map(businesses.map((b) => [b.id, b]))
  // La moneda del reporte primero; el resto, por orden.
  const currencies = [...new Set([...page.summary.map((x) => x.currency), ...page.cash.map((c) => c.currency)])].sort(
    (a, b) => Number(b === org.reporting_currency) - Number(a === org.reporting_currency) || a.localeCompare(b),
  )
  const sums = (of: (currency: string) => string | undefined) =>
    currencies.map((currency) => ({ currency, value: of(currency) ?? '0' }))

  return (
    <div className="space-y-4">
      {currencies.length > 0 && (
        <StatStrip
          stats={[
            { label: 'Devengado', amounts: sums((c) => page.summary.find((x) => x.currency === c)?.accrued) },
            { label: 'Pagado', amounts: sums((c) => page.cash.find((x) => x.currency === c)?.paid) },
            {
              label: 'Por pagar',
              amounts: sums((c) => page.summary.find((x) => x.currency === c)?.pending),
              tone: page.summary.some((x) => Number(x.pending) > 0) ? 'text-expense' : undefined,
            },
          ]}
        />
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
          description={scoped ? scoped.name : 'Todos los negocios'}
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
            chips={{ param: 'estado', label: 'Estado', options: STATUS }}
            selects={[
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
                      options: [['', 'Todos los proveedores'] as const, ...vendors.map((v) => [v.id, v.name] as const)],
                    },
                  ]
                : []),
            ]}
            period={{ value: period, years }}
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
                      <td className="px-5 py-2.5">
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
                      <td className="num hidden px-3 py-2.5 whitespace-nowrap text-muted md:table-cell">
                        {formatDate(e.expense_date)}
                      </td>
                      <td className="hidden px-3 py-2.5 lg:table-cell">
                        <span className="block max-w-[200px] truncate text-muted">{e.category_name}</span>
                        <span className="block text-xs text-subtle">{COST_TYPE_LABEL[e.cost_type]}</span>
                      </td>
                      <td className="hidden px-3 py-2.5 sm:table-cell">{status}</td>
                      <td
                        className={`num px-3 py-2.5 text-right whitespace-nowrap ${e.state === 'void' ? 'text-subtle line-through' : 'text-fg'}`}
                      >
                        {formatMoney(e.amount, e.currency)}
                      </td>
                      <td className="num hidden px-5 py-2.5 text-right whitespace-nowrap text-muted md:table-cell">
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
              periodo: period.key === 'todo' ? undefined : period.key,
              desde: period.key === 'rango' ? period.from! : undefined,
              hasta: period.key === 'rango' ? period.to! : undefined,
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
