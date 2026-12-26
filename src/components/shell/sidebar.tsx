'use client'

import { motion } from 'motion/react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Tooltip } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import { isActive, NAV_MAIN, NAV_SETTINGS, type NavItem } from './nav'
import { UserMenu, type UserMenuProps } from './user-menu'

export function Sidebar({ visible, user }: { visible: NavItem['key'][]; user: UserMenuProps }) {
  const pathname = usePathname()
  const items = NAV_MAIN.filter((i) => visible.includes(i.key))
  const all = [...items, NAV_SETTINGS]
  return (
    <aside className="sticky top-0 hidden h-dvh w-[72px] shrink-0 flex-col items-center overflow-y-auto [scrollbar-width:none] border-r border-border bg-rail pt-[calc(1rem+env(safe-area-inset-top))] pb-[calc(1rem+env(safe-area-inset-bottom))] md:flex [view-transition-name:sidebar]">
      <Link href="/overview" aria-label="Ir al resumen" className="mb-6 grid size-10 place-items-center rounded-xl">
        <Logo />
      </Link>
      <nav aria-label="Principal" className="flex flex-1 flex-col items-center gap-1.5">
        {items.map((item) => (
          <RailLink key={item.href} item={item} active={isActive(item, pathname, all)} />
        ))}
      </nav>
      <div className="flex flex-col items-center gap-1.5">
        <RailLink item={NAV_SETTINGS} active={isActive(NAV_SETTINGS, pathname, all)} />
        <div className="mt-2">
          <UserMenu {...user} />
        </div>
      </div>
    </aside>
  )
}

function RailLink({ item, active }: { item: NavItem; active: boolean }) {
  const Icon = item.icon
  return (
    <Tooltip content={item.label}>
      <Link
        href={item.href}
        aria-label={item.label}
        aria-current={active ? 'page' : undefined}
        className={cn(
          'relative grid size-10 place-items-center rounded-xl transition-colors duration-150',
          active ? 'text-fg' : 'text-subtle hover:bg-surface-2 hover:text-fg',
        )}
      >
        {active && (
          <motion.span
            layoutId="rail-active"
            className="absolute inset-0 rounded-xl border border-border-strong bg-surface-2"
            transition={{ type: 'spring', duration: 0.35, bounce: 0.12 }}
          />
        )}
        <Icon className="relative size-[19px] stroke-[1.6]" aria-hidden />
      </Link>
    </Tooltip>
  )
}

export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn('size-8', className)} aria-hidden>
      <rect x="1" y="1" width="30" height="30" rx="9" fill="var(--surface-2)" stroke="var(--border-strong)" />
      <path d="M10 9h9a4 4 0 0 1 0 8h-6v6h-3zm3 3v2h6a1 1 0 0 0 0-2z" fill="var(--accent)" />
      <circle cx="21.5" cy="21.5" r="2.5" fill="var(--expense)" />
    </svg>
  )
}
