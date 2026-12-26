'use client'

import { Printer } from 'lucide-react'
import { Button } from '@/components/ui/button'

/** Imprime o guarda como PDF la vista tal como está filtrada. */
export function PrintButton() {
  return (
    <Button size="sm" onClick={() => window.print()}>
      <Printer aria-hidden /> Imprimir o PDF
    </Button>
  )
}
