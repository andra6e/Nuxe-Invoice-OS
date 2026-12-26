import { Suspense } from 'react'
import { AnalyticsTabs } from '@/components/analytics/tabs'
import { can } from '@/lib/permissions'
import { requireAppContext } from '@/server/session'

export default async function AnalyticsLayout({ children }: { children: React.ReactNode }) {
  const { org, businesses } = await requireAppContext()
  return (
    <div className="space-y-4">
      <p className="hidden text-lg font-semibold print:block">{org.name} · Reportes</p>
      <Suspense>
        <AnalyticsTabs canExport={businesses.some((b) => can(b.permissions, 'analytics.export'))} />
      </Suspense>
      {children}
    </div>
  )
}
