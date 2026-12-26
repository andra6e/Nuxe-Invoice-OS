import { Badge } from '@/components/ui/badge'
import type { InvoiceStatus } from '@/server/types'

/** Estado mostrado (FINANCIAL_RULES §3): se deriva del estado guardado, el saldo y el vencimiento. */
export function InvoiceStatusBadge({
  status,
  overdue,
  paid,
  balance,
}: {
  status: InvoiceStatus
  overdue: boolean
  paid: string
  balance: string
}) {
  if (status === 'draft') return <Badge>Sin enviar</Badge>
  if (status === 'void') return <Badge tone="muted">Anulada</Badge>
  if (Number(balance) === 0) {
    return (
      <Badge tone="success" dot>
        Pagada
      </Badge>
    )
  }
  const partial = Number(paid) > 0
  if (overdue) {
    return (
      <Badge tone="danger" dot>
        {partial ? 'Vencida · Parcial' : 'Vencida'}
      </Badge>
    )
  }
  return (
    <Badge tone={partial ? 'accent' : 'warning'} dot>
      {partial ? 'Parcial' : 'Pendiente'}
    </Badge>
  )
}
