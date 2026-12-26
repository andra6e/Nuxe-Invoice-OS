'use client'

import { Printer } from 'lucide-react'
import { Button } from '@/components/ui/button'

/** Imprime o guarda como PDF la vista tal como está filtrada. La app iOS no puede imprimir una web: ahí no sale. */
export function PrintButton() {
  return (
    <Button size="sm" className="in-data-native:hidden" onClick={() => window.print()}>
      <Printer aria-hidden /> Imprimir o PDF
    </Button>
  )
}
