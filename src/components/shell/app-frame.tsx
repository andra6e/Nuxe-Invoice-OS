'use client'

import { DotsThreeIcon } from '@phosphor-icons/react/dist/csr/DotsThree'
import { Search } from 'lucide-react'
import { MotionConfig } from 'motion/react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import * as React from 'react'
import { ViewTransition } from 'react'
import { Logo } from '@/components/brand/logo'
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog'
import { Toaster } from '@/components/ui/toast'
import { TooltipProvider } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import { CommandPalette } from './command-palette'
import { iconWeight, isActive, mobileItems, pageTitle, type NavItem, type NavKey } from './nav'
import { ScopeSwitcher, type ScopeOption } from './scope-switcher'
import { Sidebar } from './sidebar'
import { UserMenu, type UserMenuProps } from './user-menu'

export type AppFrameProps = {
  visible: NavKey[]
  collapsed: boolean
  settings: string[]
  user: UserMenuProps
  businesses: (ScopeOption & { slug: string; canEdit: boolean })[]
  scopeId: string | null
  orgName: string
  children: React.ReactNode
}

export function AppFrame({
  visible,
  collapsed,
  settings,
  user,
  businesses,
  scopeId,
  orgName,
  children,
}: AppFrameProps) {
  const pathname = usePathname()
  const [paletteOpen, setPaletteOpen] = React.useState(false)
  const title = pageTitle(pathname)

  return (
    <MotionConfig reducedMotion="user">
      <TooltipProvider delayDuration={250}>
        <Toaster>
          <div className="flex min-h-dvh">
            <Sidebar visible={visible} user={user} collapsed={collapsed} />
            <div className="flex min-w-0 flex-1 flex-col">
              <header className="no-print sticky top-0 z-30 flex h-[calc(4rem+env(safe-area-inset-top))] items-center gap-3 border-b border-border bg-bg/85 px-4 pt-[env(safe-area-inset-top)] backdrop-blur-md md:border-b-0 md:bg-bg md:px-6 md:backdrop-blur-none">
                <Link href="/overview" aria-label="Ir al resumen" className="md:hidden">
                  <Logo />
                </Link>
                <div className="min-w-0 flex-1">
                  <h1 className="truncate text-[19px] font-medium leading-7 tracking-[-0.01em] text-fg">{title}</h1>
                  <p className="hidden truncate text-xs text-subtle sm:block md:hidden">{orgName}</p>
                </div>
                <div className="hidden sm:block">
                  <ScopeSwitcher businesses={businesses} scopeId={scopeId} />
                </div>
                <button
                  type="button"
                  onClick={() => setPaletteOpen(true)}
                  className="flex h-9 items-center gap-2 rounded-[10px] border border-border bg-surface px-3 text-[13px] text-subtle transition-colors hover:bg-surface-2 hover:text-muted md:w-64"
                >
                  <Search className="size-4" aria-hidden />
                  <span className="sr-only flex-1 text-left md:not-sr-only">Buscar</span>
                  <kbd className="hidden rounded-md border border-border px-1.5 text-[11px] md:inline">Ctrl K</kbd>
                </button>
                <div className="md:hidden">
                  <UserMenu {...user} side="top" />
                </div>
              </header>
              <div className="no-print border-b border-border px-4 py-2 sm:hidden">
                <ScopeSwitcher businesses={businesses} scopeId={scopeId} />
              </div>
              <main className="mx-auto w-full max-w-[2200px] flex-1 px-4 pt-4 pb-28 md:px-6 md:pb-10">
                <ViewTransition key={pathname} enter="vt-page" exit="vt-page" default="none">
                  <div>{children}</div>
                </ViewTransition>
              </main>
            </div>
          </div>
          <MobileNav visible={visible} pathname={pathname} />
          <CommandPalette
            visible={visible}
            settings={settings}
            businesses={businesses.map((b) => ({ slug: b.slug, name: b.name, canEdit: b.canEdit }))}
            open={paletteOpen}
            onOpenChange={setPaletteOpen}
          />
        </Toaster>
      </TooltipProvider>
    </MotionConfig>
  )
}

function MobileNav({ visible, pathname }: { visible: NavKey[]; pathname: string }) {
  const { bar, more } = mobileItems(visible)
  const [open, setOpen] = React.useState(false)
  const inMore = more.some((i) => isActive(i, pathname))
  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-40 grid auto-cols-fr grid-flow-col border-t border-border bg-rail/95 pr-[calc(8px+env(safe-area-inset-right))] pl-[calc(8px+env(safe-area-inset-left))] pt-1.5 pb-[calc(6px+env(safe-area-inset-bottom))] backdrop-blur-md md:hidden [view-transition-name:mobile-nav]"
    >
      {bar.map((item) => (
        <Link
          key={item.key}
          href={item.href}
          aria-current={isActive(item, pathname) ? 'page' : undefined}
          className={tab(isActive(item, pathname))}
        >
          <item.icon weight={iconWeight(isActive(item, pathname))} className="size-[22px]" aria-hidden />
          {item.label}
        </Link>
      ))}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger className={tab(inMore)}>
          <DotsThreeIcon className="size-[22px]" aria-hidden />
          Más
        </DialogTrigger>
        <DialogContent title="Más">
          <ul className="grid grid-cols-2 gap-2">
            {more.map((item) => (
              <li key={item.key}>
                <MoreLink item={item} active={isActive(item, pathname)} onNavigate={() => setOpen(false)} />
              </li>
            ))}
          </ul>
        </DialogContent>
      </Dialog>
    </nav>
  )
}

const tab = (active: boolean) =>
  cn(
    'flex flex-col items-center gap-0.5 rounded-lg py-1.5 text-[11px] font-medium transition-[color,transform] active:scale-95',
    active ? 'text-fg [&_svg]:text-accent' : 'text-subtle',
  )

function MoreLink({ item, active, onNavigate }: { item: NavItem; active: boolean; onNavigate: () => void }) {
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? 'page' : undefined}
      className="flex h-14 items-center gap-3 rounded-xl border border-border bg-surface-2/50 px-4 text-[14px] font-medium text-fg active:bg-surface-2"
    >
      <item.icon
        weight={iconWeight(active)}
        className={cn('size-[22px] text-muted', active && 'text-accent')}
        aria-hidden
      />
      {item.label}
    </Link>
  )
}
