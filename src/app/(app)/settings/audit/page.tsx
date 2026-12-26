import { ScrollText } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { UrlFilters } from '@/components/forms/url-filters'
import { EmptyState } from '@/components/ui/empty-state'
import { Pagination } from '@/components/ui/pagination'
import { Panel, PanelHeader } from '@/components/ui/panel'
import { AUDIT_ACTION_LABEL, AUDIT_ENTITY_LABEL, describeChanges } from '@/lib/audit'
import { formatDateTime, formatMoney } from '@/lib/format'
import { can } from '@/lib/permissions'
import { auditListParamsSchema } from '@/lib/schemas'
import { listAuditLogs } from '@/server/queries'
import { requireAppContext } from '@/server/session'
import type { AuditEntry } from '@/server/types'

export const metadata: Metadata = { title: 'Auditoría' }

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)

const DETAIL: Record<string, string> = {
  invoices: '/invoices',
  payments: '/payments',
  expenses: '/expenses',
  clients: '/clients',
}

export default async function AuditPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const { org, businesses } = await requireAppContext()
  const readable = businesses.filter((b) => org.role === 'owner' || can(b.permissions, 'audit.read'))
  if (org.role !== 'owner' && readable.length === 0) notFound()

  const raw = await searchParams
  const f = auditListParamsSchema.parse(Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, first(v)])))
  const page = await listAuditLogs({
    organizationId: org.id,
    businessId: f.negocio,
    entityType: f.sobre,
    action: f.accion,
    from: f.desde,
    to: f.hasta,
    page: f.pagina,
    pageSize: f.por,
  })
  const names = new Map(businesses.map((b) => [b.id, b.name]))
  const filtered = !!(f.negocio || f.sobre || f.accion || f.desde || f.hasta)

  return (
    <Panel>
      <PanelHeader
        icon={<ScrollText />}
        title="Auditoría"
        description="Quién hizo cada cambio, cuándo y qué valor había antes. Este registro no se puede editar."
      />
      <Suspense>
        <UrlFilters
          label="Filtrar la auditoría"
          selects={[
            {
              param: 'negocio',
              label: 'Negocio',
              options: [['', 'Todos los negocios'] as const, ...readable.map((b) => [b.id, b.name] as const)],
            },
            {
              param: 'sobre',
              label: 'Qué cambió',
              options: [['', 'Todo'] as const, ...Object.entries(AUDIT_ENTITY_LABEL)],
            },
            {
              param: 'accion',
              label: 'Acción',
              options: [['', 'Todas las acciones'] as const, ...Object.entries(AUDIT_ACTION_LABEL)],
            },
          ]}
          dates="Fecha del cambio"
        />
      </Suspense>
      {page.items.length === 0 ? (
        <EmptyState
          icon={<ScrollText />}
          title={filtered ? 'Ningún cambio con estos filtros' : 'Todavía no hay cambios registrados'}
          description={filtered ? 'Prueba con otro período o quita un filtro.' : undefined}
        />
      ) : (
        <ol className="divide-y divide-border border-t border-border">
          {page.items.map((entry) => (
            <AuditRow
              key={entry.id}
              entry={entry}
              timezone={org.timezone}
              business={entry.business_id ? names.get(entry.business_id) : undefined}
            />
          ))}
        </ol>
      )}
      <Pagination
        pathname="/settings/audit"
        params={Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, first(v)]))}
        page={page.page}
        pageSize={page.page_size}
        total={page.total}
        noun={['cambio', 'cambios']}
      />
    </Panel>
  )
}

function AuditRow({ entry, timezone, business }: { entry: AuditEntry; timezone: string; business?: string }) {
  const { visible, hidden } = describeChanges(entry.changes)
  const base = DETAIL[entry.entity_type]
  const title = entry.label ?? (entry.amount && entry.currency ? formatMoney(entry.amount, entry.currency) : null)
  return (
    <li className="grid gap-x-6 gap-y-1 px-5 py-3 text-[13px] md:grid-cols-[13rem_1fr]">
      <div className="text-xs text-muted">
        <time dateTime={entry.created_at} className="num block text-fg">
          {formatDateTime(entry.created_at, timezone)}
        </time>
        <span className="break-words">{entry.actor ?? 'Sistema'}</span>
      </div>
      <div className="min-w-0">
        <p className="break-words text-fg">
          <span className="text-muted">
            {AUDIT_ACTION_LABEL[entry.action] ?? entry.action} ·{' '}
            {AUDIT_ENTITY_LABEL[entry.entity_type] ?? entry.entity_type}
          </span>
          {title && (
            <>
              {' '}
              {base && entry.entity_id && entry.action !== 'delete' ? (
                <Link href={`${base}/${entry.entity_id}`} className="font-medium hover:underline">
                  {title}
                </Link>
              ) : (
                <span className="font-medium">{title}</span>
              )}
            </>
          )}
          {business && <span className="text-muted"> · {business}</span>}
        </p>
        {entry.reason && <p className="break-words text-muted">Motivo: {entry.reason}</p>}
        {visible.length > 0 && (
          <ul className="mt-1 space-y-0.5 text-xs text-muted">
            {visible.map((c) => (
              <li key={c.label} className="break-words">
                {c.label}
                {c.from === null && c.to === null ? (
                  ': cambió'
                ) : (
                  <>
                    : <span>{c.from ?? 'vacío'}</span> <span aria-label="pasó a">→</span>{' '}
                    <span className="text-fg">{c.to ?? 'vacío'}</span>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
        {visible.length === 0 && hidden > 0 && (
          <p className="mt-1 text-xs text-muted">
            {hidden === 1 ? 'Cambió un dato interno' : `Cambiaron ${hidden} datos internos`}
          </p>
        )}
      </div>
    </li>
  )
}
