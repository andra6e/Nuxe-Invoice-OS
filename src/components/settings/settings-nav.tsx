'use client'

import { motion } from 'motion/react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { SLIDE } from '@/lib/motion'
import { cn } from '@/lib/utils'
import { SETTINGS_LINKS } from './settings-links'

/** Secciones de Configuración: columna en escritorio, tira deslizable en el teléfono. Solo las que viven aquí. */
export function SettingsNav({ allowed }: { allowed: string[] }) {
  const pathname = usePathname()
  const links = SETTINGS_LINKS.filter(
    (l) => allowed.includes(l.href) && /^\/(settings|services|businesses)/.test(l.href),
  )
  const groups = [...new Set(links.map((l) => l.group))]
  return (
    <nav
      aria-label="Configuración"
      className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] md:mx-0 md:px-0 lg:sticky lg:top-20 lg:overflow-visible"
    >
      <ul className="flex w-max gap-1 lg:w-auto lg:flex-col lg:gap-4">
        {groups.map((g) => (
          <li key={g} className="contents lg:block">
            <p className="mb-1 hidden px-3 text-[11px] font-medium text-subtle lg:block">{g}</p>
            <ul className="contents lg:flex lg:flex-col lg:gap-0.5">
              {links
                .filter((l) => l.group === g)
                .map((l) => {
                  const active = pathname === l.href || pathname.startsWith(`${l.href}/`)
                  return (
                    <li key={l.href}>
                      <Link
                        href={l.href}
                        aria-current={active ? 'page' : undefined}
                        className={cn(
                          'relative flex h-9 items-center gap-2.5 rounded-[10px] px-3 text-[13px] font-medium whitespace-nowrap transition-colors',
                          active ? 'text-fg' : 'text-muted hover:bg-surface hover:text-fg',
                        )}
                      >
                        {active && (
                          <motion.span
                            layoutId="settings-active"
                            className="absolute inset-0 rounded-[10px] border border-border bg-surface"
                            transition={SLIDE}
                          />
                        )}
                        <l.icon className="relative size-4 shrink-0 stroke-[1.7]" aria-hidden />
                        <span className="relative">{l.label}</span>
                      </Link>
                    </li>
                  )
                })}
            </ul>
          </li>
        ))}
      </ul>
    </nav>
  )
}
