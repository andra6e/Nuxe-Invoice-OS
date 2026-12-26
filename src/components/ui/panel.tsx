import * as React from 'react'
import { cn } from '@/lib/utils'

export function Panel({ className, ...props }: React.ComponentProps<'section'>) {
  return <section className={cn('rounded-[16px] border border-border bg-surface', className)} {...props} />
}

export function PanelHeader({
  icon,
  title,
  description,
  actions,
  className,
}: {
  icon?: React.ReactNode
  title: React.ReactNode
  description?: React.ReactNode
  actions?: React.ReactNode
  className?: string
}) {
  return (
    <header className={cn('flex flex-wrap items-center gap-3 px-5 pt-4 pb-3', className)}>
      {icon && <IconBox>{icon}</IconBox>}
      {/* basis-40: con poco ancho las acciones bajan de línea en vez de aplastar el título. */}
      <div className="min-w-0 flex-1 basis-40">
        <h2 className="truncate text-[15px] font-medium leading-6 text-fg">{title}</h2>
        {description && <p className="text-xs text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  )
}

/** Cuadro del icono de los paneles: borde fino, fondo apenas elevado. */
export function IconBox({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <span
      aria-hidden
      className={cn(
        'grid size-9 shrink-0 place-items-center rounded-[10px] border border-border bg-surface-2 text-muted [&_svg]:size-[18px] [&_svg]:stroke-[1.6]',
        className,
      )}
    >
      {children}
    </span>
  )
}
