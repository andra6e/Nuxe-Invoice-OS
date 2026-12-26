'use client'

import { ChartPie, Plus } from 'lucide-react'
import Link from 'next/link'
import { Donut, toSlices, useSlice } from '@/components/charts/donut'
import { ACCENT_TOP, accentHue } from '@/components/charts/palette'
import { ViewToggle } from '@/components/charts/view-toggle'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { Panel, PanelHeader } from '@/components/ui/panel'
import { formatMoney } from '@/lib/format'
import { useView } from '@/lib/use-view'
import type { Generated } from '@/server/types'

/**
 * Cuánto generó cada cliente en el período. La suma es la del indicador: el trabajo de una agencia cuenta para quien lo
 * paga. Sin leyenda: cada parte dice su nombre, importe y participación al señalarla.
 */
export function ClientShare({
  data,
  label,
  period,
  href,
  canAdd,
  className,
}: {
  data: Generated
  /** «Generado», «Facturado» o «Cobrado». */
  label: string
  period: string
  href: string
  /** Puede crear una factura. */
  canAdd: boolean
  className?: string
}) {
  const state = useSlice()
  const [view, setView] = useView('resumen-clientes')
  const { currency } = data
  const title = `${label} por cliente`
  const clients = data.clients.filter((c) => Number(c.amount) > 0)
  const { slices } = toSlices(
    clients.map((c) => ({ key: c.id, label: c.name, amount: c.amount, share: c.share, href: `/clients/${c.id}` })),
    { color: accentHue, top: ACCENT_TOP },
  )
  return (
    <Panel deep className={className} style={{ ['--i' as string]: 6 }}>
      <PanelHeader
        icon={<ChartPie />}
        title={title}
        actions={clients.length > 0 && <ViewToggle view={view} onChange={setView} subject={title} compact />}
      />
      {clients.length === 0 ? (
        <EmptyState
          icon={<ChartPie />}
          title="Nada en este período"
          className="flex-1 border-t border-border"
          action={
            canAdd && (
              <Button size="sm" asChild>
                <Link href="/invoices/new">
                  <Plus aria-hidden /> Nueva factura
                </Link>
              </Button>
            )
          }
        />
      ) : view === 'table' ? (
        <div className="relative flex-1 border-t border-border">
          {/* Fuera del flujo: con muchos clientes se desplaza la lista, no crece la fila. */}
          <div
            tabIndex={0}
            role="region"
            aria-label={title}
            className="animate-[fade_var(--dur)_linear] overflow-auto px-2.5 py-2 @4xl:absolute @4xl:inset-0"
          >
            <table className="w-full text-left text-[13px]">
              <caption className="sr-only">
                {title}, {period}
              </caption>
              <thead className="sr-only">
                <tr>
                  <th scope="col">Cliente</th>
                  <th scope="col">Importe</th>
                  <th scope="col">% del total</th>
                </tr>
              </thead>
              <tbody className="rows-in">
                {clients.map((c) => (
                  <tr key={c.id}>
                    <th scope="row" className="w-full max-w-0 truncate px-2.5 py-2 font-normal">
                      <Link href={`/clients/${c.id}`} className="text-fg hover:underline">
                        {c.name}
                      </Link>
                    </th>
                    <td className="num px-2.5 py-2 text-right font-medium whitespace-nowrap text-fg">
                      {formatMoney(c.amount, currency)}
                    </td>
                    <td className="num px-2.5 py-2 text-right whitespace-nowrap text-muted">
                      {c.share === null ? '—' : `${c.share} %`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="flex flex-1 px-3 pb-3">
          <Donut
            slices={slices}
            state={state}
            currency={currency}
            label={title}
            center={{ title: label, amount: data.total, caption: period, href }}
          />
        </div>
      )}
    </Panel>
  )
}
