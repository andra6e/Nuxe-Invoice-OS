'use client'

import { RefreshCw } from 'lucide-react'
import { useRun } from '@/components/forms/use-run'
import { Button } from '@/components/ui/button'
import { generateRecurringExpenses } from '@/server/actions/expenses'

/** Genera los gastos «por revisar» de las recurrencias vencidas (manual en el MVP: no hay tarea programada). */
export function GenerateRecurringButton({
  organizationId,
  businessId,
  size = 'sm',
}: {
  organizationId: string
  businessId: string | null
  size?: 'sm' | 'md'
}) {
  const { run, pending, error } = useRun()
  return (
    <span className="inline-flex flex-col items-end gap-1">
      <Button
        size={size}
        loading={pending}
        onClick={() => run(() => generateRecurringExpenses(organizationId, businessId))}
      >
        <RefreshCw /> Generar
      </Button>
      {error && (
        <span role="alert" className="text-xs text-danger">
          {error}
        </span>
      )}
    </span>
  )
}
