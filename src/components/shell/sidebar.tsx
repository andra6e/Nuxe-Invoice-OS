'use client'

import { CaretDoubleLeftIcon } from '@phosphor-icons/react/dist/csr/CaretDoubleLeft'
import { CaretDoubleRightIcon } from '@phosphor-icons/react/dist/csr/CaretDoubleRight'
import { motion } from 'motion/react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import * as React from 'react'
import { Logo, Wordmark } from '@/components/brand/logo'
import { Tooltip } from '@/components/ui/tooltip'
import { SLIDE } from '@/lib/motion'
import { cn } from '@/lib/utils'
import { iconWeight, isActive, navItems, type NavItem, type NavKey } from './nav'
import { UserMenu, type UserMenuProps } from './user-menu'

/** Menú lateral: desplegado con nombres, o plegado a iconos. En pantallas medianas siempre va plegado. */
export function Sidebar({
  visible,
  user,
  collapsed: initial,
}: {
  visible: NavKey[]
  user: UserMenuProps
  collapsed: boolean
}) {
  const pathname = usePathname()
  const [collapsed, setCollapsed] = React.useState(initial)
  const items = navItems(visible)

  function toggle() {
    const next = !collapsed
    setCollapsed(next)
    // Preferencia de pantalla: la lee el servidor para que la página no salte al cargar.
    document.cookie = `sf_menu=${next ? 'plegado' : 'abierto'}; path=/; max-age=31536000; samesite=lax`
  }

  const group = (key: NavItem['group'], title: string) => (
    <div role="group" aria-label={title}>
      {!collapsed && (
        <p aria-hidden className="mb-1 hidden px-3 text-[11px] font-medium text-subtle xl:block">
          {title}
        </p>
      )}
      <ul className="flex flex-col gap-1">
        {items
          .filter((i) => i.group === key)
          .map((item) => (
            <li key={item.key}>
              <SideLink item={item} active={isActive(item, pathname)} collapsed={collapsed} />
            </li>
          ))}
      </ul>
    </div>
  )

  return (
    <aside
      data-collapsed={collapsed || undefined}
      className={cn(
        'sticky top-0 hidden h-dvh w-[72px] lg:w-[64px] shrink-0 flex-col border-r border-border bg-rail px-3 pt-[calc(1rem+env(safe-area-inset-top))] pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:flex',
        'transition-[width] duration-[260ms] ease-[var(--ease-out)] [view-transition-name:sidebar]',
        !collapsed && 'xl:w-[186px]',
      )}
    >
      <Link
        href="/overview"
        aria-label="Nuxe Financial OS: ir al resumen"
        className="mb-5 flex h-10 items-center gap-3 overflow-hidden rounded-xl pl-2.5"
      >
        <Logo />
        {!collapsed && <Wordmark className="hidden w-[90px] text-[14px] xl:block" />}
      </Link>
      <nav
        aria-label="Principal"
        className="-mx-3 flex flex-1 flex-col gap-5 overflow-x-hidden overflow-y-auto px-3 [scrollbar-width:none]"
      >
        {group('main', 'Principal')}
        {group('admin', 'Administración')}
      </nav>
      <div className="flex flex-col gap-2 pt-3">
        <button
          type="button"
          onClick={toggle}
          aria-expanded={!collapsed}
          aria-label={collapsed ? 'Desplegar el menú' : 'Plegar el menú'}
          className="hidden h-9 items-center gap-3 rounded-xl px-3.5 text-[13px] text-subtle transition-colors hover:bg-surface-2 hover:text-fg xl:flex"
        >
          {collapsed ? (
            <CaretDoubleRightIcon weight="light" className="size-[18px]" />
          ) : (
            <CaretDoubleLeftIcon weight="light" className="size-[18px] shrink-0" />
          )}
          {!collapsed && 'Plegar'}
        </button>
        <UserMenu {...user} wide={!collapsed} />
      </div>
    </aside>
  )
}

function SideLink({ item, active, collapsed }: { item: NavItem; active: boolean; collapsed: boolean }) {
  const Icon = item.icon
  const link = (
    <Link
      href={item.href}
      aria-label={item.label}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'group relative flex h-10 items-center gap-3 rounded-xl px-3.5 text-[13.5px] font-medium transition-colors duration-150',
        active ? 'text-fg' : 'text-muted hover:bg-surface-2/70 hover:text-fg',
      )}
    >
      {active && (
        <motion.span
          layoutId="side-active"
          className="absolute inset-0 rounded-xl border border-border-strong bg-surface-2"
          transition={SLIDE}
        />
      )}
      <Icon
        weight={iconWeight(active)}
        className={cn(
          'relative size-[20px] shrink-0 transition-transform duration-150 group-active:scale-90',
          active && 'text-accent',
        )}
        aria-hidden
      />
      {!collapsed && <span className="relative hidden truncate xl:block">{item.label}</span>}
    </Link>
  )
  return collapsed ? <Tooltip content={item.label}>{link}</Tooltip> : link
}
