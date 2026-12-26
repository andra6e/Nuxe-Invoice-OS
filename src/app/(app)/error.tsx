'use client'

import { RotateCcw, TriangleAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { Panel } from '@/components/ui/panel'

export default function AppError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <Panel>
      <EmptyState
        icon={<TriangleAlert />}
        title="No se pudo cargar esta página"
        description="Puede ser la conexión o un fallo temporal. Tus datos no se modificaron."
        action={
          <Button onClick={reset}>
            <RotateCcw /> Reintentar
          </Button>
        }
      />
    </Panel>
  )
}
