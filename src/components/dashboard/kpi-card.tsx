import type { LucideIcon } from 'lucide-react'
import Link from 'next/link'
import { IconBox } from '@/components/ui/panel'
import { Meter } from '@/components/ui/meter'
import { cn } from '@/lib/utils'

/**
 * Tarjeta KPI de la referencia: título, icono, cifra, medidor de rayas y comparación.
 * `value` null = no hay datos todavía (se distingue de un 0 real).
 */
export function KpiCard({
  title,
  icon: Icon,
  tint,
  value,
  meter,
  caption,
  href,
  className,
}: {
  title: string
  icon: LucideIcon
  tint: string
  value: string | null
  meter: number | null
  caption: React.ReactNode
  /** Detalle de la cifra. */
  href?: string
  className?: string
}) {
  return (
    <section
      className={cn(
        'panel-tint relative flex flex-col gap-3 rounded-[16px] border border-border bg-surface px-5 pt-4 pb-4',
        className,
      )}
      style={{ ['--tint' as string]: tint }}
    >
      <div className="flex items-start justify-between gap-3">
        <h2 className="pt-1.5 text-[14px] font-medium text-fg">
          {href ? (
            // El enlace cubre toda la tarjeta sin anidar el resto del contenido.
            <Link href={href} className="rounded-sm after:absolute after:inset-0 after:rounded-[16px]">
              {title}
            </Link>
          ) : (
            title
          )}
        </h2>
        <IconBox className="bg-surface-2/80">
          <Icon />
        </IconBox>
      </div>
      <p
        className={cn(
          'num text-[28px] font-semibold leading-8 tracking-[-0.02em]',
          value === null ? 'text-subtle' : 'text-fg',
        )}
      >
        {value ?? '—'}
      </p>
      <Meter value={meter} color={tint} />
      <p className="text-xs text-muted">{caption}</p>
    </section>
  )
}
