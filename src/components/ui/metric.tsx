import { cn } from '@/lib/utils'

/** Cifra de resumen sobre una lista (dentro de un <dl>). */
export function Metric({
  label,
  value,
  hint,
  tone,
}: {
  label: string
  value: string
  hint?: string
  tone?: 'danger' | 'warning' | 'success'
}) {
  return (
    <div className="rounded-[16px] border border-border bg-surface px-5 py-4">
      <dt className="text-xs text-muted">{label}</dt>
      <dd
        className={cn(
          'num mt-1 text-xl font-semibold tracking-tight',
          tone === 'danger'
            ? 'text-danger'
            : tone === 'warning'
              ? 'text-expense'
              : tone === 'success'
                ? 'text-success'
                : 'text-fg',
        )}
      >
        {value}
      </dd>
      {hint && <dd className="mt-0.5 text-xs text-subtle">{hint}</dd>}
    </div>
  )
}
