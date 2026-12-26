'use client'

import { ChevronDown } from 'lucide-react'
import * as React from 'react'
import { cn } from '@/lib/utils'
import { Collapse } from './collapse'

/** Fila que guarda lo opcional: plegada dice en una línea lo que contiene. Lo escrito se conserva al plegarla. */
export function Disclosure({
  title,
  summary,
  open,
  onToggle,
  problem,
  children,
}: {
  title: string
  summary: React.ReactNode
  open: boolean
  onToggle: () => void
  problem?: boolean
  children: React.ReactNode
}) {
  const id = React.useId()
  return (
    <div className={cn('border-t border-border', problem && 'shadow-[inset_2px_0_0_var(--danger)]')}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={onToggle}
        className="flex min-h-11 w-full items-center gap-3 px-5 py-2 text-left text-[13px] transition-colors hover:bg-surface-2/50"
      >
        <span className="shrink-0 font-medium text-fg">{title}</span>
        <span className="num min-w-0 flex-1 truncate text-right text-muted">{!open && summary}</span>
        <ChevronDown
          aria-hidden
          className={cn('size-4 shrink-0 text-subtle transition-transform duration-200', open && 'rotate-180')}
        />
      </button>
      <Collapse open={open} id={id}>
        <div className="px-5 pt-1 pb-4">{children}</div>
      </Collapse>
    </div>
  )
}
