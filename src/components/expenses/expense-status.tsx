import { Badge } from '@/components/ui/badge'
import type { CostType, ExpenseState } from '@/server/types'

/** Estado mostrado de un gasto (FINANCIAL_RULES §3): se deriva del estado guardado y de lo pagado. */
export function ExpenseStateBadge({ state }: { state: ExpenseState }) {
  switch (state) {
    case 'void':
      return <Badge tone="muted">Anulado</Badge>
    case 'review':
      return (
        <Badge tone="violet" dot>
          Por revisar
        </Badge>
      )
    case 'paid':
      return (
        <Badge tone="success" dot>
          Pagado
        </Badge>
      )
    case 'partial':
      return (
        <Badge tone="accent" dot>
          Parcial
        </Badge>
      )
    default:
      return (
        <Badge tone="warning" dot>
          Pendiente
        </Badge>
      )
  }
}

export const COST_TYPE_LABEL: Record<CostType, string> = { direct: 'Directo', general: 'General' }
