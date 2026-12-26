import { Badge } from '@/components/ui/badge'
import type { AllocationStatus, PaymentStatus } from '@/server/types'

export function PaymentStatusBadge({ status, unallocated }: { status: PaymentStatus; unallocated: string }) {
  if (status === 'void') return <Badge tone="muted">Anulado</Badge>
  if (Number(unallocated) > 0) {
    return (
      <Badge tone="warning" dot>
        Saldo a favor
      </Badge>
    )
  }
  return (
    <Badge tone="success" dot>
      Aplicado
    </Badge>
  )
}

export function AllocationStatusBadge({ status }: { status: AllocationStatus }) {
  return status === 'active' ? <Badge tone="success">Activa</Badge> : <Badge tone="muted">Revertida</Badge>
}
