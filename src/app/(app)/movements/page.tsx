import { ArrowLeftRight, Download, Plus } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { Notice } from '@/components/analytics/report-parts'
import { UrlFilters } from '@/components/forms/url-filters'
import { MoneyTabs } from '@/components/movements/money-tabs'
import { MovementTable } from '@/components/movements/movement-table'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { Pagination } from '@/components/ui/pagination'
import { Panel } from '@/components/ui/panel'
import { StatStrip } from '@/components/ui/stat-strip'
import { resolvePeriod } from '@/lib/period'
import { can } from '@/lib/permissions'
import { movementListParamsSchema } from '@/lib/schemas'
import { getYears, listMovements } from '@/server/queries'
import { first, type RawParams } from '@/server/report-params'
import { requireAppContext } from '@/server/session'

export const metadata: Metadata = { title: 'Movimientos' }

const KINDS = { todos: 'all', entradas: 'in', salidas: 'out', anulados: 'void' } as const
const OPTIONS = [
  ['todos', 'Todos'],
  ['entradas', 'Entradas'],
  ['salidas', 'Salidas'],
  ['anulados', 'Anulados'],
] as const

/** El dinero que entró y salió, en la fecha en que se movió y con su origen. */
export default async function MovementsPage({ searchParams }: { searchParams: Promise<RawParams> }) {
  const { org, businesses, scope } = await requireAppContext()
  const inn = businesses.filter((b) => can(b.permissions, 'payments.read'))
  const out = businesses.filter((b) => can(b.permissions, 'expenses.read'))
  const readable = businesses.filter((b) => inn.includes(b) || out.includes(b))
  if (readable.length === 0) notFound()

  const raw = Object.fromEntries(Object.entries(await searchParams).map(([k, v]) => [k, first(v)]))
  const f = movementListParamsSchema.parse(raw)
  const period = resolvePeriod(raw, org.today, f.q ? 'todo' : 'mes')
  const scoped = scope && readable.some((b) => b.id === scope.id) ? scope : null
  const [page, years] = await Promise.all([
    listMovements({
      organization_id: org.id,
      business_id: scoped?.id ?? null,
      kind: KINDS[f.tipo],
      q: f.q || null,
      from: period.from,
      to: period.to,
      currency: org.reporting_currency,
      page: f.pagina,
      page_size: f.por,
    }),
    getYears(org.id, org.today),
  ])
  if (!page) notFound()

  const canPay = businesses.some((b) => b.active && can(b.permissions, 'payments.record'))
  const canSpend = businesses.some((b) => b.active && can(b.permissions, 'expenses.write'))
  const canExport = readable.some((b) => can(b.permissions, 'analytics.export'))
  const query: Record<string, string | undefined> = {
    q: f.q || undefined,
    tipo: f.tipo === 'todos' ? undefined : f.tipo,
    periodo: period.key,
    desde: period.key === 'rango' ? period.from! : undefined,
    hasta: period.key === 'rango' ? period.to! : undefined,
  }
  const one = (value: string) => [{ value, currency: page.currency }]

  return (
    <div className="space-y-4">
      <MoneyTabs
        current="/movements"
        payments={inn.length > 0}
        reconcile={inn.some((b) => can(b.permissions, 'payments.allocate'))}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] text-muted">
          <span className="font-medium text-fg">{scoped ? scoped.name : 'Todos los negocios'}</span> · en{' '}
          {page.currency}
        </p>
        <div className="flex flex-wrap gap-2">
          {canExport && (
            <Button asChild>
              <Link href="/analytics/exports">
                <Download /> Exportar
              </Link>
            </Button>
          )}
          {canSpend && (
            <Button asChild>
              <Link href="/expenses/new">
                <Plus /> Gasto
              </Link>
            </Button>
          )}
          {canPay && (
            <Button asChild variant="primary">
              <Link href="/payments/new">
                <Plus /> Cobro
              </Link>
            </Button>
          )}
        </div>
      </div>

      {page.missing > 0 && (
        <Notice action={{ href: '/settings/currencies', label: 'Registrar tasa' }}>
          {page.missing === 1 ? '1 movimiento no tiene' : `${page.missing} movimientos no tienen`} tasa a{' '}
          {page.currency}: {page.missing === 1 ? 'quedó' : 'quedaron'} fuera de estas sumas.
        </Notice>
      )}
      <StatStrip
        stats={[
          { label: 'Entradas', amounts: one(page.in), tone: 'text-success' },
          { label: 'Salidas', amounts: one(page.out) },
          { label: 'Flujo neto', amounts: one(page.net), tone: Number(page.net) < 0 ? 'text-expense' : undefined },
        ]}
      />

      <Panel className="overflow-hidden">
        <Suspense>
          <UrlFilters
            label="Buscar movimientos"
            placeholder="Cliente, proveedor, factura o referencia"
            chips={{ param: 'tipo', label: 'Tipo', options: OPTIONS }}
            period={{ value: period, years }}
          />
        </Suspense>
        {page.items.length === 0 ? (
          <EmptyState
            icon={<ArrowLeftRight />}
            title={f.q || f.tipo !== 'todos' ? 'Ningún movimiento coincide' : `Sin movimientos en ${period.label}`}
            action={
              period.key !== 'todo' && (
                <Button asChild>
                  <Link
                    href={`/movements?${new URLSearchParams({ periodo: 'todo', ...(f.q && { q: f.q }), ...(f.tipo !== 'todos' && { tipo: f.tipo }) })}`}
                  >
                    Buscar en todo el historial
                  </Link>
                </Button>
              )
            }
            className="border-t border-border"
          />
        ) : (
          <MovementTable items={page.items} businesses={readable} currency={page.currency} detailed />
        )}
        {(page.total > 0 || f.pagina > 1) && (
          <Pagination
            pathname="/movements"
            params={{ ...query, por: f.por === 25 ? undefined : String(f.por) }}
            page={page.page}
            pageSize={page.page_size}
            total={page.total}
            noun={['movimiento', 'movimientos']}
          />
        )}
      </Panel>
      {page.undated > 0 && (
        <p className="text-xs text-muted">
          {page.undated === 1 ? '1 cobro importado no tiene' : `${page.undated} cobros importados no tienen`} fecha: no
          se {page.undated === 1 ? 'convierte ni entra' : 'convierten ni entran'} en las sumas.
        </p>
      )}
    </div>
  )
}
