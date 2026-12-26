import type { LucideIcon } from 'lucide-react'
import Link from 'next/link'
import { Motes } from '@/components/motion/ambient'
import { Amount } from '@/components/ui/amount'
import { IconBox } from '@/components/ui/panel'
import { Meter } from '@/components/ui/meter'
import { cn } from '@/lib/utils'

const MOTES = ['kpi0', 'kpi1', 'kpi2', 'kpi3'] as const

/**
 * Tarjeta KPI de la referencia: título, icono, cifra, medidor de rayas y comparación.
 * `value` null = no hay datos todavía (se distingue de un 0 real).
 */
export function KpiCard({
  title,
  by,
  icon: Icon,
  tint,
  value,
  currency,
  meter,
  caption,
  note,
  href,
  index = 0,
  className,
}: {
  title: string
  /** Con qué fecha se cuenta la cifra. */
  by: string
  icon: LucideIcon
  tint: string
  value: string | null
  currency: string
  meter: number | null
  caption: React.ReactNode
  note?: React.ReactNode
  /** Detalle de la cifra. */
  href?: string
  index?: number
  className?: string
}) {
  return (
    <section
      className={cn(
        'panel-tint breathe-tint rise lift relative flex flex-col gap-2.5 rounded-[16px] border border-border bg-surface px-4 py-3.5 md:gap-3 md:px-5 md:py-4',
        className,
      )}
      style={{ ['--tint' as string]: tint, ['--i' as string]: index }}
    >
      <span aria-hidden className="sheen" />
      <Motes set={MOTES[index % 4]!} />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-[14px] leading-5 font-medium text-fg">
            {href ? (
              // El enlace cubre toda la tarjeta sin anidar el resto del contenido.
              <Link href={href} className="rounded-sm after:absolute after:inset-0 after:rounded-[16px]">
                {title}
              </Link>
            ) : (
              title
            )}
          </h2>
          <p className="truncate text-xs text-muted">{by}</p>
        </div>
        <IconBox className="icon-in bg-surface-2/80 max-md:hidden">
          <Icon />
        </IconBox>
      </div>
      <p
        className={cn(
          'num text-[clamp(17px,5.2vw,22px)] leading-7 font-semibold tracking-[-0.02em] md:text-[28px] md:leading-8',
          value === null ? 'text-subtle' : 'text-fg',
        )}
      >
        {value === null ? '—' : <Amount value={value} currency={currency} intro />}
      </p>
      <Meter value={meter} color={tint} />
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-xs text-muted">
        <span>{caption}</span>
        {note && <span className="num text-fg">{note}</span>}
      </div>
    </section>
  )
}
