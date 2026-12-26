import { History } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ImportWizard } from '@/components/import/import-wizard'
import { Badge } from '@/components/ui/badge'
import { EmptyState } from '@/components/ui/empty-state'
import { Panel, PanelHeader } from '@/components/ui/panel'
import { formatDateTime } from '@/lib/format'
import { IMPORT_KINDS, KIND_NAME, SOURCE_NAME } from '@/lib/import'
import { can } from '@/lib/permissions'
import { listImports } from '@/server/queries'
import { requireAppContext } from '@/server/session'

export const metadata: Metadata = { title: 'Importar' }

export default async function ImportPage() {
  const { org, businesses } = await requireAppContext()
  const allowed = businesses.filter((b) => can(b.permissions, 'import.run'))
  if (allowed.length === 0) notFound()
  const imports = await listImports(org.id)
  const names = new Map(businesses.map((b) => [b.id, b.name]))
  return (
    <div className="grid max-w-5xl grid-cols-1 gap-4">
      <ImportWizard businesses={allowed.filter((b) => b.active).map((b) => ({ id: b.id, name: b.name }))} />
      <Panel>
        <PanelHeader icon={<History />} title="Importaciones anteriores" />
        {imports.length === 0 ? (
          <EmptyState title="Todavía no has importado nada" />
        ) : (
          <ul className="divide-y divide-border border-t border-border">
            {imports.map((i) => (
              <li key={i.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3 text-[13px]">
                <div className="min-w-0 flex-1 basis-60">
                  <Link
                    href={`/settings/import/${i.id}`}
                    className="block truncate font-medium text-fg hover:underline"
                  >
                    {i.label}
                  </Link>
                  <p className="text-xs text-muted">
                    {names.get(i.business_id)} · {SOURCE_NAME[i.source]} · {formatDateTime(i.created_at, org.timezone)}
                  </p>
                </div>
                <p className="text-xs text-muted">
                  {IMPORT_KINDS.filter((k) => i.counts[k]?.imported)
                    .map((k) => `${i.counts[k]!.imported} ${KIND_NAME[k].toLowerCase()}`)
                    .join(', ') || 'Nada nuevo'}
                </p>
                {i.status === 'reverted' ? (
                  <Badge>Deshecha</Badge>
                ) : i.differences > 0 ? (
                  <Badge tone="warning">{i.differences === 1 ? '1 diferencia' : `${i.differences} diferencias`}</Badge>
                ) : (
                  <Badge tone="success">Cuadra</Badge>
                )}
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  )
}
