'use client'

import { ChartPie, Plus } from 'lucide-react'
import Link from 'next/link'
import * as React from 'react'
import { Donut, toSlices, useSlice } from '@/components/charts/donut'
import { EXPENSE_TOP, expenseHue } from '@/components/charts/palette'
import { ViewToggle } from '@/components/charts/view-toggle'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { Panel, PanelHeader } from '@/components/ui/panel'
import { formatMoney } from '@/lib/format'
import { useView } from '@/lib/use-view'

export type ExpensePart = { key: string; label: string; amount: string; share: string | null; href: string }

/** En qué se gastó durante el período. Sin leyenda: cada parte dice su nombre, importe y participación al señalarla. */
export function ExpenseBreakdown({
  items,
  total,
  label,
  period,
  currency,
  href,
  canAdd,
  className,
}: {
  items: ExpensePart[]
  total: string
  /** «Gastos devengados» o «Gastos pagados». */
  label: string
  period: string
  currency: string
  href: string
  /** Puede registrar un gasto. */
  canAdd: boolean
  className?: string
}) {
  const state = useSlice()
  const [view, setView] = useView('resumen-gastos')
  const parts = items.filter((c) => Number(c.amount) > 0)
  const { slices } = toSlices(parts, { color: expenseHue, top: EXPENSE_TOP, others: 'Otras' })
  return (
    <Panel deep className={className} style={{ ['--i' as string]: 6 }}>
      <PanelHeader
        icon={<ChartPie />}
        title="Desglose de gastos"
        actions={parts.length > 0 && <ViewToggle view={view} onChange={setView} subject="Desglose de gastos" compact />}
      />
      {parts.length === 0 ? (
        <EmptyState
          icon={<ChartPie />}
          title="Sin gastos en este período"
          className="flex-1 border-t border-border"
          action={
            canAdd && (
              <Button size="sm" asChild>
                <Link href="/expenses/new">
                  <Plus aria-hidden /> Registrar gasto
                </Link>
              </Button>
            )
          }
        />
      ) : view === 'table' ? (
        <div className="flex-1 animate-[fade_var(--dur)_linear] overflow-auto border-t border-border px-2.5 py-2">
          <table className="w-full text-left text-[13px]">
            <caption className="sr-only">
              {label} por categoría, {period}
            </caption>
            <thead className="sr-only">
              <tr>
                <th scope="col">Categoría</th>
                <th scope="col">Importe</th>
                <th scope="col">% del total</th>
              </tr>
            </thead>
            <tbody className="rows-in">
              {parts.map((c) => (
                <tr key={c.key}>
                  <th scope="row" className="w-full max-w-0 truncate px-2.5 py-2 font-normal">
                    <Link href={c.href} className="text-fg hover:underline">
                      {c.label}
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
      ) : (
        <div className="flex flex-1 px-3 pb-3">
          <Donut
            slices={slices}
            state={state}
            currency={currency}
            label={`${label} por categoría`}
            center={{ title: label, amount: total, caption: period, href }}
          />
        </div>
      )}
    </Panel>
  )
}
