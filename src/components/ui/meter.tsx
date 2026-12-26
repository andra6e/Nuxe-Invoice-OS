import { cn } from '@/lib/utils'

/**
 * Medidor de rayas de las tarjetas KPI. `value` entre 0 y 1; null = sin datos (todo apagado).
 * Es decorativo: la cifra y su texto ya dicen lo mismo, así que se oculta a lectores de pantalla.
 */
export function Meter({ value, color, className }: { value: number | null; color: string; className?: string }) {
  const pct = value === null ? 0 : Math.max(0, Math.min(1, value)) * 100
  return (
    <div aria-hidden className={cn('meter w-full', className)} style={{ ['--meter-color' as string]: color }}>
      <span style={{ width: `${pct}%` }} />
    </div>
  )
}
