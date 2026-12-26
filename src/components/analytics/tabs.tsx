'use client'

import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import { cn } from '@/lib/utils'

const TABS = [
  ['/analytics', 'Rendimiento'],
  ['/analytics/financial', 'Análisis financiero'],
  ['/analytics/receivables', 'Cuentas por cobrar y pagar'],
  ['/analytics/detail', 'Detalle'],
  ['/analytics/currencies', 'Monedas'],
  ['/analytics/exports', 'Exportar'],
] as const
/** Filtros que se conservan al cambiar de reporte. */
const KEEP = ['periodo', 'desde', 'hasta', 'base', 'moneda', 'cliente']

export function AnalyticsTabs({ canExport }: { canExport: boolean }) {
  const pathname = usePathname()
  const params = useSearchParams()
  const kept = new URLSearchParams(KEEP.flatMap((k) => (params.get(k) ? [[k, params.get(k)!]] : [])))
  const qs = kept.size ? `?${kept}` : ''
  return (
    <nav aria-label="Reportes" className="no-print -mx-4 overflow-x-auto px-4 md:mx-0 md:px-0">
      <ul className="flex min-w-max gap-1 border-b border-border">
        {TABS.filter(([href]) => canExport || href !== '/analytics/exports').map(([href, label]) => (
          <li key={href}>
            <Link
              href={`${href}${qs}`}
              aria-current={pathname === href ? 'page' : undefined}
              className={cn(
                '-mb-px block border-b-2 px-3 py-2 text-[13px] font-medium transition-colors',
                pathname === href ? 'border-accent text-fg' : 'border-transparent text-muted hover:text-fg',
              )}
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
