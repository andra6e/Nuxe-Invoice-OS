import { Suspense } from 'react'
import { AnalyticsTabs } from '@/components/analytics/tabs'
import { requireAppContext } from '@/server/session'

export default async function AnalyticsLayout({ children }: { children: React.ReactNode }) {
  const { org } = await requireAppContext()
  return (
    <div className="space-y-4">
      <p className="hidden text-lg font-semibold print:block">{org.name} · Analítica</p>
      <Suspense>
        <AnalyticsTabs />
      </Suspense>
      {children}
    </div>
  )
}
