'use client'

import { ChartPie, Table2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { View } from '@/lib/use-view'
import { cn } from '@/lib/utils'

/** El mismo botón en todos los paneles: dice a qué se cambia. */
export function ViewToggle({
  view,
  onChange,
  subject,
  compact,
  className,
}: {
  view: View
  onChange: (view: View) => void
  /** De qué panel es, para lectores de pantalla. */
  subject?: string
  /** Solo el icono, con su nombre para lectores de pantalla. */
  compact?: boolean
  className?: string
}) {
  const table = view === 'table'
  return (
    <Button
      size={compact ? 'icon-sm' : 'sm'}
      variant="ghost"
      title={compact ? (table ? 'Ver gráfico' : 'Ver tabla') : undefined}
      className={cn('no-print', className)}
      onClick={() => onChange(table ? 'chart' : 'table')}
    >
      {table ? <ChartPie aria-hidden /> : <Table2 aria-hidden />}{' '}
      <span className={cn(compact && 'sr-only')}>{table ? 'Gráfico' : 'Tabla'}</span>
      {subject && <span className="sr-only">: {subject}</span>}
    </Button>
  )
}
