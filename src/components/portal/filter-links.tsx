import Link from 'next/link'
import { cn } from '@/lib/utils'

/** Filtro de una sola opción por enlaces: funciona sin JavaScript y queda en la URL. */
export function FilterLinks({
  label,
  options,
}: {
  label: string
  options: { label: string; href: string; active: boolean }[]
}) {
  return (
    <nav aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <Link
          key={o.href}
          href={o.href}
          scroll={false}
          aria-current={o.active ? 'true' : undefined}
          className={cn(
            'rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors',
            o.active ? 'border-accent/50 bg-accent-soft text-fg' : 'border-border text-muted hover:text-fg',
          )}
        >
          {o.label}
        </Link>
      ))}
    </nav>
  )
}
