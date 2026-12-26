import { ChevronLeft } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Notice } from '@/components/analytics/report-parts'
import { ImportActions } from '@/components/import/import-actions'
import { ImportReport } from '@/components/import/import-report'
import { formatDateTime } from '@/lib/format'
import { SOURCE_NAME } from '@/lib/import'
import { getImport } from '@/server/queries'
import { requireAppContext } from '@/server/session'

export const metadata: Metadata = { title: 'Importación' }

export default async function ImportDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { org, businesses } = await requireAppContext()
  const report = await getImport(id)
  if (!report || report.organization_id !== org.id) notFound()
  const business = businesses.find((b) => b.id === report.business_id)
  return (
    <div className="grid max-w-5xl grid-cols-1 gap-4">
      <Link href="/settings/import" className="inline-flex items-center gap-1 text-[13px] text-muted hover:text-fg">
        <ChevronLeft className="size-4" aria-hidden /> Importar
      </Link>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="break-words text-lg font-medium text-fg">{report.label}</h2>
          <p className="text-[13px] text-muted">
            {business?.name} · {SOURCE_NAME[report.source]} · {formatDateTime(report.created_at, org.timezone)}
            {report.created_by && ` · ${report.created_by}`}
          </p>
        </div>
        <ImportActions report={report} />
      </div>
      {report.status === 'reverted' && (
        <Notice>
          Se deshizo el {formatDateTime(report.reverted_at, org.timezone)}. Motivo: {report.revert_reason}. Las cifras
          de abajo son las del momento de importar.
        </Notice>
      )}
      <ImportReport report={report} />
    </div>
  )
}
