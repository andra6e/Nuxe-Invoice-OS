import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ExportList } from '@/components/analytics/export-list'
import { ReportHeader } from '@/components/analytics/report-parts'
import { can } from '@/lib/permissions'
import { reportParams, type RawParams } from '@/server/report-params'

export const metadata: Metadata = { title: 'Exportar' }

export default async function ExportsPage({ searchParams }: { searchParams: Promise<RawParams> }) {
  const p = await reportParams(await searchParams, 'anio')
  if (!p) notFound()
  if (!(p.business ? [p.business] : p.readable).every((b) => can(b.permissions, 'analytics.export'))) notFound()
  return (
    <>
      <ReportHeader params={p} pathname="/analytics/exports" />
      <ExportList query={p.query()} />
    </>
  )
}
