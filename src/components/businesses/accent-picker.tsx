'use client'

import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'

/** Colores de marca permitidos: los de la referencia, todos legibles sobre fondo oscuro y claro. */
export const ACCENTS = ['#2BD2C1', '#3EA8DC', '#8178F2', '#E9A23B', '#45D08A', '#F06A6A', '#D4709B', '#A4A4AA']

export function AccentPicker({ id, value, onChange }: { id: string; value: string; onChange: (v: string) => void }) {
  return (
    <div id={id} role="radiogroup" aria-label="Color del negocio" className="flex h-9 flex-wrap items-center gap-2">
      {ACCENTS.map((c) => {
        const active = c.toLowerCase() === value?.toLowerCase()
        return (
          <button
            key={c}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={c}
            onClick={() => onChange(c)}
            className={cn(
              'grid size-7 place-items-center rounded-full ring-offset-2 ring-offset-surface transition',
              active ? 'ring-2 ring-fg/70' : 'hover:scale-110',
            )}
            style={{ background: c }}
          >
            {active && <Check className="size-3.5 text-black/70" aria-hidden />}
          </button>
        )
      })}
    </div>
  )
}
