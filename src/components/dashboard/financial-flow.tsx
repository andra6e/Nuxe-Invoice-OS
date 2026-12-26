'use client'

import { ArrowUpRight, ChartLine } from 'lucide-react'
import Link from 'next/link'
import * as React from 'react'
import { TrendChart } from '@/components/charts/trend-chart'
import { ViewToggle } from '@/components/charts/view-toggle'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { Panel, PanelHeader } from '@/components/ui/panel'
import { Segmented } from '@/components/ui/segmented'
import { useView } from '@/lib/use-view'
import type { TrendPoint } from '@/server/types'

type Range = '3' | '6' | '12' | 'all'
/** Meses que devuelve la base como máximo. */
const MAX = 36

/** Ingresos y gastos mes a mes. El tramo se recorta aquí: los importes ya vienen calculados por mes. */
export function FinancialFlow({
  points,
  currency,
  labels,
  months,
  href,
  className,
}: {
  points: TrendPoint[]
  currency: string
  labels: { income: string; expense: string; result: string }
  /** Meses del período de la pantalla; null = todo el historial. Si pasa de un año, se abre entero. */
  months: number | null
  href: string
  className?: string
}) {
  const [picked, setPicked] = React.useState<Range | null>(null)
  const [view, setView] = useView('resumen')
  const options = (
    [
      { value: '3', label: '3M' },
      { value: '6', label: '6M' },
      { value: '12', label: '1A' },
      { value: 'all', label: points.length >= MAX ? '3A' : 'Todo' },
    ] as const
  ).filter((o) => o.value === 'all' || Number(o.value) <= points.length)
  const range = picked ?? (months === null || months > 12 ? 'all' : '12')
  const shown = range === 'all' ? points : points.slice(-Number(range))

  return (
    <Panel deep className={className} style={{ ['--i' as string]: 5 }}>
      <PanelHeader
        icon={<ChartLine />}
        title="Flujo financiero"
        actions={
          <>
            <Segmented label="Meses del gráfico" value={range} onChange={setPicked} options={[...options]} />
            <ViewToggle view={view} onChange={setView} subject="Flujo financiero" compact />
            <Button size="icon-sm" variant="ghost" title="Ver reportes" asChild>
              <Link href={href}>
                <ArrowUpRight aria-hidden />
                <span className="sr-only">Ver reportes</span>
              </Link>
            </Button>
          </>
        }
      />
      {shown.some((s) => s.count > 0) ? (
        <TrendChart
          points={shown}
          currency={currency}
          labels={labels}
          height={300}
          fill
          view="resumen"
          toggle={false}
        />
      ) : (
        <EmptyState
          icon={<ChartLine />}
          title="Sin operaciones en estos meses"
          className="flex-1 border-t border-border"
        />
      )}
    </Panel>
  )
}
