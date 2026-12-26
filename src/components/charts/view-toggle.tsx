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
  className,
}: {
  view: View
  onChange: (view: View) => void
  /** De qué panel es, para lectores de pantalla. */
  subject?: string
  className?: string
}) {
  const table = view === 'table'
  return (
    <Button
      size="sm"
      variant="ghost"
      className={cn('no-print', className)}
      onClick={() => onChange(table ? 'chart' : 'table')}
    >
      {table ? <ChartPie aria-hidden /> : <Table2 aria-hidden />} {table ? 'Gráfico' : 'Tabla'}
      {subject && <span className="sr-only">: {subject}</span>}
    </Button>
  )
}
