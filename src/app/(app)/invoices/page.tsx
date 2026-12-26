import { FileText, Plus } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { UrlFilters } from '@/components/forms/url-filters'
import { InvoiceTable } from '@/components/invoices/invoice-table'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { Panel } from '@/components/ui/panel'
import { StatStrip } from '@/components/ui/stat-strip'
import { DATE_FIELDS, DATE_PARAMS, SORT_PARAMS, SORTS, STATUS_OPTIONS, type SortParam } from '@/lib/invoice-list'
import { periodTitle, resolvePeriod } from '@/lib/period'
import { can } from '@/lib/permissions'
import { quickCan } from '@/lib/quick-edit'
import { invoiceListParamsSchema } from '@/lib/schemas'
import { getYears, listInvoices } from '@/server/queries'
import { first, type RawParams } from '@/server/report-params'
import { requireAppContext } from '@/server/session'

export const metadata: Metadata = { title: 'Facturas' }

/** Texto y fechas se leen mejor de menor a mayor; el dinero, al revés. */
const ASC_FIRST: SortParam[] = ['cliente', 'estado', 'vence']

export default async function InvoicesPage({ searchParams }: { searchParams: Promise<RawParams> }) {
  const { org, businesses, scope } = await requireAppContext()
  const readable = businesses.filter(
    (b) => can(b.permissions, 'invoices.read') && can(b.permissions, 'invoices.read_amounts'),
  )
  if (readable.length === 0) notFound()

  const raw = Object.fromEntries(Object.entries(await searchParams).map(([k, v]) => [k, first(v)]))
  const f = invoiceListParamsSchema.parse({ ...raw, orden: raw.orden ?? null })
  // Abre en el año en curso (D-095). Una búsqueda recorre todo el historial mientras no se elija un período.
  const period = resolvePeriod(raw, org.today, f.q ? 'todo' : 'anio')
  const scoped = scope && readable.some((b) => b.id === scope.id) ? scope : null
  const field = DATE_FIELDS[f.fecha]

  const [page, years] = await Promise.all([
    listInvoices({
      organizationId: org.id,
      businessId: scoped?.id,
      status: f.estado,
      q: f.q,
      dateField: field.sql,
      from: period.from,
      to: period.to,
      group: true,
      sort: f.orden ? SORTS[f.orden] : undefined,
      dir: f.dir,
      pageSize: 100,
    }),
    getYears(org.id, org.today),
  ])

  const canCreate = businesses.some((b) => b.active && can(b.permissions, 'invoices.write_draft'))
  const filters = {
    ...f,
    from: period.from,
    to: period.to,
    businessId: scoped?.id ?? null,
  }
  const link = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(Object.entries(raw).flatMap(([k, v]) => (v ? [[k, v]] : [])))
    for (const [k, v] of Object.entries(changes)) {
      if (v) next.set(k, v)
      else next.delete(k)
    }
    return next.size ? `/invoices?${next}` : '/invoices'
  }
  const sortHref = Object.fromEntries(
    SORT_PARAMS.map((key) => {
      const firstDir = ASC_FIRST.includes(key) ? 'asc' : 'desc'
      const dir = f.orden === key ? (f.dir === 'asc' ? 'desc' : 'asc') : firstDir
      return [key, link({ orden: key, dir })]
    }),
  ) as Record<SortParam, string>
  const newInvoice = canCreate && (
    <Button asChild variant="primary">
      <Link href="/invoices/new">
        <Plus /> Nueva factura
      </Link>
    </Button>
  )
  const filtered = !!f.q || f.estado !== 'all'
  // Cada moneda por separado: aquí no se convierte nada.
  const sums = (key: 'issued' | 'paid' | 'balance' | 'drafts') =>
    page.totals.length
      ? page.totals.map((t) => ({ value: t[key], currency: t.currency }))
      : [{ value: '0', currency: scoped?.base_currency ?? org.reporting_currency }]

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] text-muted">
          <span className="font-medium text-fg">{scoped ? scoped.name : 'Todos los negocios'}</span> ·{' '}
          {periodTitle(period)} · {field.label.toLowerCase()}
        </p>
        {newInvoice}
      </div>

      <StatStrip
        stats={[
          { label: 'Facturado', amounts: sums('issued') },
          { label: 'Cobrado', amounts: sums('paid') },
          { label: 'Por cobrar', amounts: sums('balance') },
          { label: 'Sin enviar', amounts: sums('drafts') },
        ]}
      />

      <Panel className="overflow-hidden">
        <Suspense>
          <UrlFilters
            label="Buscar facturas"
            placeholder="Buscar por número o cliente"
            chips={{ param: 'estado', label: 'Estado', options: STATUS_OPTIONS }}
            selects={[
              {
                param: 'fecha',
                label: 'Agrupar y filtrar por',
                options: DATE_PARAMS.map((k) => [k, DATE_FIELDS[k].label] as const),
              },
            ]}
            period={{ value: period, years }}
          />
        </Suspense>
        {page.total === 0 ? (
          <EmptyState
            icon={<FileText />}
            title={filtered ? 'Ninguna factura coincide' : `Sin facturas en ${period.label}`}
            action={
              period.key !== 'todo' ? (
                <Button asChild>
                  <Link href={link({ periodo: 'todo', desde: null, hasta: null })}>Buscar en todo el historial</Link>
                </Button>
              ) : (
                !filtered && newInvoice
              )
            }
            className="border-t border-border"
          />
        ) : (
          <InvoiceTable
            // Con otros filtros, o si entra o sale una factura, la tabla empieza de nuevo; al cambiar un dato, no.
            key={JSON.stringify([filters, page.total])}
            items={page.items}
            months={page.months}
            filters={filters}
            businesses={readable.map((b) => ({ id: b.id, name: b.name, accent: b.accent, can: quickCan(b) }))}
            sort={{ by: f.orden, desc: f.dir === 'desc', href: sortHref }}
            noDate={field.empty}
            openAll={filtered}
            today={org.today}
          />
        )}
      </Panel>
    </div>
  )
}
