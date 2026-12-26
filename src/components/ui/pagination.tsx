import { ChevronLeft, ChevronRight } from 'lucide-react'
import Link from 'next/link'
import { cn } from '@/lib/utils'

/**
 * Paginación por enlaces (funciona sin JavaScript). `params` son los filtros actuales de la URL;
 * `pageKey` y `sizeKey` los nombres de los parámetros de página y tamaño. Con `sizes` vacío el tamaño es fijo.
 */
export function Pagination({
  pathname,
  params,
  page,
  pageSize,
  total,
  sizes = [10, 25, 50],
  pageKey = 'pagina',
  sizeKey = 'por',
  noun = ['resultado', 'resultados'],
}: {
  pathname: string
  params: Record<string, string | undefined>
  page: number
  pageSize: number
  total: number
  sizes?: number[]
  pageKey?: string
  sizeKey?: string
  noun?: [string, string]
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize))
  const href = (changes: Record<string, string | number | null>) => {
    const sp = new URLSearchParams()
    for (const [k, v] of Object.entries({ ...params, ...changes })) {
      if (v !== undefined && v !== null && v !== '') sp.set(k, String(v))
    }
    if (sp.get(pageKey) === '1') sp.delete(pageKey)
    const qs = sp.toString()
    return qs ? `${pathname}?${qs}` : pathname
  }
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1
  const to = Math.min(page * pageSize, total)

  return (
    <nav
      aria-label="Paginación"
      className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-3 text-xs text-muted"
    >
      <p className="num">
        {total === 0 ? `0 ${noun[1]}` : `${from}–${to} de ${total} ${total === 1 ? noun[0] : noun[1]}`}
      </p>
      <div className="flex items-center gap-3">
        <span className={cn('hidden items-center gap-1', sizes.length > 0 && 'sm:flex')}>
          Por página
          {sizes.map((s) => (
            <Link
              key={s}
              href={href({ [sizeKey]: s === 25 ? null : s, [pageKey]: null })}
              aria-current={s === pageSize ? 'true' : undefined}
              className={cn('num rounded-md px-1.5 py-0.5', s === pageSize ? 'bg-surface-2 text-fg' : 'hover:text-fg')}
            >
              {s}
            </Link>
          ))}
        </span>
        <span className="flex items-center gap-1">
          <PageLink href={page > 1 ? href({ [pageKey]: page - 1 }) : null} label="Página anterior">
            <ChevronLeft className="size-4" />
          </PageLink>
          <span className="num px-1 text-fg">
            {page} / {pages}
          </span>
          <PageLink href={page < pages ? href({ [pageKey]: page + 1 }) : null} label="Página siguiente">
            <ChevronRight className="size-4" />
          </PageLink>
        </span>
      </div>
    </nav>
  )
}

function PageLink({ href, label, children }: { href: string | null; label: string; children: React.ReactNode }) {
  const cls = 'grid size-8 place-items-center rounded-lg border border-border'
  if (!href)
    return (
      <span role="link" aria-disabled="true" aria-label={label} className={cn(cls, 'opacity-40')}>
        {children}
      </span>
    )
  return (
    <Link href={href} aria-label={label} className={cn(cls, 'text-fg hover:bg-surface-2')} scroll={false}>
      {children}
    </Link>
  )
}
