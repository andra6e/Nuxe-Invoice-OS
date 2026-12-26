'use client'

import { Tooltip as T } from 'radix-ui'
import * as React from 'react'

export const TooltipProvider = T.Provider

export function Tooltip({
  content,
  side = 'right',
  children,
}: {
  content: React.ReactNode
  side?: 'top' | 'right' | 'bottom' | 'left'
  children: React.ReactNode
}) {
  return (
    <T.Root>
      <T.Trigger asChild>{children}</T.Trigger>
      <T.Portal>
        <T.Content
          side={side}
          sideOffset={8}
          className="z-50 rounded-lg border border-border bg-surface-3 px-2.5 py-1.5 text-xs font-medium text-fg shadow-pop data-[state=delayed-open]:animate-[pop-in_120ms_var(--ease-out)] data-[state=closed]:animate-[dlg-fade-out_80ms_forwards]"
        >
          {content}
        </T.Content>
      </T.Portal>
    </T.Root>
  )
}
