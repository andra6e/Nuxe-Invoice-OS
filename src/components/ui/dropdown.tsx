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
          'glass z-50 min-w-48 rounded-[14px] p-1.5 text-[13px] text-fg origin-[var(--radix-dropdown-menu-content-transform-origin)] data-[state=open]:animate-[pop-in_160ms_var(--ease-out)] data-[state=closed]:animate-[pop-out_100ms_var(--ease-in-out)_forwards]',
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
        'flex cursor-default select-none items-center gap-2 rounded-lg px-2.5 py-1.5 outline-none data-[disabled]:opacity-50 data-[highlighted]:bg-[var(--glass-hover)] [&_svg]:size-4 [&_svg]:text-muted',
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
        'flex cursor-default select-none items-center gap-2 rounded-lg py-1.5 pr-2.5 pl-8 outline-none data-[highlighted]:bg-[var(--glass-hover)] relative',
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
  return <M.Separator className="my-1 h-px bg-[var(--glass-edge)] opacity-60" />
}
