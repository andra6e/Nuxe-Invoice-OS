'use client'

import { useInView } from 'motion/react'
import * as React from 'react'
import { ViewToggle } from '@/components/charts/view-toggle'
import { Panel, PanelHeader } from '@/components/ui/panel'
import { useView } from '@/lib/use-view'
import { cn } from '@/lib/utils'

/**
 * Panel de reporte: gráfico de entrada y la misma información en tabla a un clic. La elección se recuerda por panel.
 * El gráfico se dibuja cuando se llega a él; en papel sale terminado.
 */
export function ChartPanel({
  view: name,
  icon,
  title,
  description,
  actions,
  chart,
  table,
  index = 0,
  id,
  className,
}: {
  /** Con qué nombre se recuerda la elección. */
  view: string
  icon?: React.ReactNode
  title: string
  description?: React.ReactNode
  actions?: React.ReactNode
  chart: React.ReactNode
  table: React.ReactNode
  /** Turno en la entrada de la pantalla. */
  index?: number
  id?: string
  className?: string
}) {
  const [view, setView] = useView(name)
  const body = React.useRef<HTMLDivElement>(null)
  const seen = useInView(body, { once: true, amount: 0.15 })
  return (
    <Panel
      id={id}
      className={cn('rise flex min-w-0 flex-col', id && 'scroll-mt-20', className)}
      style={{ ['--i' as string]: index }}
    >
      <PanelHeader
        icon={icon}
        title={title}
        description={description}
        actions={
          <>
            {actions}
            <ViewToggle view={view} onChange={setView} subject={title} />
          </>
        }
      />
      <div ref={body} data-seen={seen} className="flex min-w-0 flex-1 flex-col">
        <div key={view} className="flex flex-1 animate-[fade_var(--dur)_linear] flex-col">
          {view === 'table' ? table : chart}
        </div>
      </div>
    </Panel>
  )
}
