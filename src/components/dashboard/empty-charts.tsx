import { ChartLine, ChartPie, History } from 'lucide-react'
import { Panel, PanelHeader } from '@/components/ui/panel'

/** Marco del gráfico de flujo sin datos: ejes y rejilla reales, ninguna serie inventada. */
export function FlowPanelEmpty({ currency }: { currency: string }) {
  return (
    <Panel className="flex min-h-[380px] flex-col">
      <PanelHeader icon={<ChartLine />} title="Flujo financiero" description={`Cobros y gastos · ${currency}`} />
      <div className="relative mx-5 mb-5 flex-1 overflow-hidden rounded-xl">
        <div className="dot-grid absolute inset-0 opacity-70" aria-hidden />
        <div className="absolute inset-0 flex flex-col justify-between py-2" aria-hidden>
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="border-t border-dashed border-border/80" />
          ))}
        </div>
        <div className="relative grid h-full place-items-center px-6 py-10 text-center">
          <div>
            <p className="text-sm font-medium text-fg">Todavía no hay movimientos</p>
            <p className="mx-auto mt-1 max-w-xs text-[13px] text-muted">
              La línea de cobros (turquesa) y la de gastos (ámbar) aparecen con el primer pago o gasto registrado.
            </p>
          </div>
        </div>
      </div>
    </Panel>
  )
}

export function BreakdownPanelEmpty() {
  const r = 78
  const c = 2 * Math.PI * r
  return (
    <Panel className="flex min-h-[380px] flex-col">
      <PanelHeader icon={<ChartPie />} title="Desglose de gastos" description="Por categoría" />
      <div className="grid flex-1 place-items-center px-5 pb-6">
        <div className="relative grid place-items-center">
          <svg viewBox="0 0 200 200" className="size-[200px]" aria-hidden>
            <circle
              cx="100"
              cy="100"
              r={r}
              fill="none"
              stroke="var(--meter-off)"
              strokeWidth="22"
              strokeDasharray={`${c / 48} ${c / 96}`}
            />
          </svg>
          <div className="absolute text-center">
            <p className="text-sm font-medium text-fg">Sin gastos</p>
            <p className="text-xs text-muted">en este período</p>
          </div>
        </div>
      </div>
    </Panel>
  )
}

export function RecentPanelEmpty() {
  const cols = ['ID', 'Descripción', 'Fecha', 'Categoría', 'Importe', 'Estado']
  return (
    <Panel>
      <PanelHeader icon={<History />} title="Transacciones recientes" />
      <div className="px-3 pb-3">
        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full min-w-[640px] text-left text-[13px]">
            <thead>
              <tr className="border-b border-border text-xs text-muted">
                {cols.map((c) => (
                  <th key={c} scope="col" className="px-4 py-2.5 font-medium">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td colSpan={cols.length} className="px-4 py-10 text-center">
                  <p className="text-sm font-medium text-fg">Sin transacciones</p>
                  <p className="mt-1 text-[13px] text-muted">
                    Aquí verás cobros, gastos y desembolsos en cuanto se registren.
                  </p>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </Panel>
  )
}
