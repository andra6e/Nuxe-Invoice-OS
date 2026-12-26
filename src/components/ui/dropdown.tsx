'use client'

import { Check } from 'lucide-react'
import { DropdownMenu as M } from 'radix-ui'
import * as React from 'react'
import { cn } from '@/lib/utils'

export const Dropdown = M.Root
export const DropdownTrigger = M.Trigger
export const DropdownGroup = M.Group

export function DropdownContent({ className, align = 'end', ...props }: React.ComponentProps<typeof M.Content>) {
  return (
    <M.Portal>
      <M.Content
        align={align}
        sideOffset={6}
        className={cn(
          'z-50 min-w-48 rounded-xl border border-border bg-surface-3 p-1 text-[13px] text-fg shadow-pop data-[state=open]:animate-[pop-in_140ms_var(--ease-out)]',
          className,
        )}
        {...props}
      />
    </M.Portal>
  )
}

export function DropdownItem({ className, ...props }: React.ComponentProps<typeof M.Item>) {
  return (
    <M.Item
      className={cn(
        'flex cursor-default select-none items-center gap-2 rounded-lg px-2.5 py-1.5 outline-none data-[disabled]:opacity-50 data-[highlighted]:bg-surface-2 [&_svg]:size-4 [&_svg]:text-muted',
        className,
      )}
      {...props}
    />
  )
}

export function DropdownRadioItem({ className, children, ...props }: React.ComponentProps<typeof M.RadioItem>) {
  return (
    <M.RadioItem
      className={cn(
        'flex cursor-default select-none items-center gap-2 rounded-lg py-1.5 pr-2.5 pl-8 outline-none data-[highlighted]:bg-surface-2 relative',
        className,
      )}
      {...props}
    >
      <M.ItemIndicator className="absolute left-2.5">
        <Check className="size-4 text-accent" />
      </M.ItemIndicator>
      {children}
    </M.RadioItem>
  )
}

export const DropdownRadioGroup = M.RadioGroup

export function DropdownLabel({ className, ...props }: React.ComponentProps<typeof M.Label>) {
  return (
    <M.Label
      className={cn('px-2.5 pt-1.5 pb-1 text-[11px] font-medium uppercase tracking-wide text-subtle', className)}
      {...props}
    />
  )
}

export function DropdownSeparator() {
  return <M.Separator className="my-1 h-px bg-border" />
}
