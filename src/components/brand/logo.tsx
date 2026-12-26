import { cn } from '@/lib/utils'

export const APP_NAME = 'Sistema Financiero'

/** Símbolo propio: una «F» de una sola pieza y un cuarto de moneda. Los iconos de la app salen de estos mismos trazos. */
export const LOGO_PATHS = ['M5 27V13a8 8 0 0 1 8-8h14v4a5 5 0 0 1-5 5H14v13z', 'M17 17h10v2a8 8 0 0 1-8 8h-2z'] as const

export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn('size-7 shrink-0', className)} aria-hidden>
      <path d={LOGO_PATHS[0]} fill="var(--accent)" />
      <path d={LOGO_PATHS[1]} fill="var(--text)" />
    </svg>
  )
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn('text-[15px] leading-[1.15] font-semibold tracking-[-0.02em] text-fg', className)}>
      {APP_NAME}
    </span>
  )
}
