import type { LucideIcon } from 'lucide-react'
import Link from 'next/link'
import { Delta } from '@/components/analytics/report-parts'
import { Amount } from '@/components/ui/amount'
import { Meter } from '@/components/ui/meter'
import { IconBox } from '@/components/ui/panel'
import { cn } from '@/lib/utils'

/**
 * Tarjeta KPI de la referencia, con cuatro datos y ninguno más: nombre, importe, medidor y variación (D-100).
 * `value` null = no hay datos todavía (se distingue de un 0 real).
 */
export function KpiCard({
  title,
  icon: Icon,
  tint,
  value,
  previous,
  inverse,
  currency,
  meter,
  href,
  index = 0,
}: {
  title: string
  icon: LucideIcon
  tint: string
  value: string | null
  /** Importe del período anterior, para la variación. */
  previous: string | undefined
  /** Subir es lo que se marca en ámbar (gastos). */
  inverse?: boolean
  currency: string
  meter: number | null
  /** Detalle de la cifra. */
  href: string
  index?: number
}) {
  return (
    <section
      className="depth panel-tint rise lift @container flex min-w-0 flex-col px-4 py-3.5 md:px-5 md:py-4"
      style={{ ['--tint' as string]: tint, ['--i' as string]: index }}
    >
      <div className="flex items-center justify-between gap-3 md:min-h-8">
        <h2 className="truncate text-[13px] leading-5 font-medium text-fg/85">
          {/* El enlace cubre toda la tarjeta sin anidar el resto del contenido. */}
          <Link href={href} className="rounded-sm after:absolute after:inset-0 after:rounded-[16px]">
            {title}
          </Link>
        </h2>
        <IconBox className="icon-in size-8 rounded-[9px] max-md:hidden [&_svg]:size-4">
          <Icon />
        </IconBox>
      </div>
      <p
        className={cn(
          'num mt-1 text-[clamp(19px,5.6vw,26px)] leading-9 font-semibold tracking-[-0.03em] whitespace-nowrap md:mt-0.5 md:text-[clamp(22px,1.55vw,29px)] md:leading-10',
          value === null ? 'text-subtle' : 'text-fg',
        )}
      >
        {value === null ? '—' : <Amount value={value} currency={currency} intro />}
      </p>
      <Meter value={meter} color={tint} className="mt-2 mb-2.5" />
      <p className="flex min-w-0 text-xs leading-[18px] text-muted">
        <Delta current={value} previous={previous} currency={currency} inverse={inverse} brief />
      </p>
    </section>
  )
}
