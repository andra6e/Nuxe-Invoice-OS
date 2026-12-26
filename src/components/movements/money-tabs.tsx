import Link from 'next/link'
import { cn } from '@/lib/utils'

const TABS = [
  ['/movements', 'Todo'],
  ['/payments', 'Cobros'],
  ['/payments/reconcile', 'Conciliación'],
] as const

/** Las tres vistas del dinero que entra y sale. */
export function MoneyTabs({
  current,
  payments,
  reconcile,
}: {
  current: (typeof TABS)[number][0]
  payments: boolean
  reconcile: boolean
}) {
  const tabs = TABS.filter(([href]) => (href === '/payments' ? payments : href === '/movements' || reconcile))
  if (tabs.length < 2) return null
  return (
    <nav aria-label="Movimientos" className="no-print -mx-4 overflow-x-auto px-4 md:mx-0 md:px-0">
      <ul className="flex min-w-max gap-1 border-b border-border">
        {tabs.map(([href, label]) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={current === href ? 'page' : undefined}
              className={cn(
                '-mb-px block border-b-2 px-3 py-2 text-[13px] font-medium transition-colors',
                current === href ? 'border-accent text-fg' : 'border-transparent text-muted hover:text-fg',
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
