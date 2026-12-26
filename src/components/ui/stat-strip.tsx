import { Amount } from '@/components/ui/amount'
import { formatMoney } from '@/lib/format'
import { cn } from '@/lib/utils'

export type Stat = {
  label: string
  /** Un importe por moneda: la primera va grande y nunca se suman entre sí. */
  amounts: { value: string; currency: string }[]
  tone?: string
  hint?: React.ReactNode
}

const COLS: Record<number, string> = { 2: 'grid-cols-2', 3: 'grid-cols-3', 4: 'grid-cols-2 lg:grid-cols-4' }

/** Sumas de lo que muestra la lista de debajo. */
export function StatStrip({ stats }: { stats: Stat[] }) {
  return (
    <dl
      className={cn(
        'grid gap-px overflow-hidden rounded-[16px] border border-border bg-border',
        COLS[stats.length] ?? 'grid-cols-2',
      )}
    >
      {stats.map((s) => {
        const [main, ...others] = s.amounts
        return (
          <div key={s.label} className="min-w-0 bg-surface px-4 py-3.5 sm:px-5">
            <dt className="truncate text-xs text-muted">{s.label}</dt>
            <dd
              className={cn(
                'num mt-0.5 truncate text-[15px] font-semibold tracking-tight sm:text-lg',
                s.tone ?? 'text-fg',
              )}
            >
              {main ? <Amount value={main.value} currency={main.currency} /> : '—'}
            </dd>
            {others
              .filter((o) => Number(o.value) !== 0)
              .map((o) => (
                <dd key={o.currency} className="num truncate text-xs text-muted">
                  {formatMoney(o.value, o.currency)}
                </dd>
              ))}
            {s.hint && <dd className="text-xs text-muted">{s.hint}</dd>}
          </div>
        )
      })}
    </dl>
  )
}
