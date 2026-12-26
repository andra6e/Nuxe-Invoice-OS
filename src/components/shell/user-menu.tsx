'use client'

import { LogOut, Monitor, Moon, Sun, UserRound } from 'lucide-react'
import Link from 'next/link'
import { useTransition } from 'react'
import {
  Dropdown,
  DropdownContent,
  DropdownItem,
  DropdownLabel,
  DropdownRadioGroup,
  DropdownRadioItem,
  DropdownSeparator,
  DropdownTrigger,
} from '@/components/ui/dropdown'
import { roleLabel } from '@/lib/permissions'
import { cn, initials } from '@/lib/utils'
import { signOut } from '@/server/actions/auth'
import { setTheme } from '@/server/actions/context'

export type UserMenuProps = {
  name: string | null
  email: string
  role: string
  theme: string
  side?: 'top' | 'right' | 'bottom'
  profileHref?: string
  /** Con nombre y rol al lado, en el menú desplegado. */
  wide?: boolean
}

export function UserMenu({
  name,
  email,
  role,
  theme,
  side = 'right',
  profileHref = '/settings/profile',
  wide,
}: UserMenuProps) {
  const [, start] = useTransition()
  const label = name || email
  return (
    <Dropdown>
      <DropdownTrigger
        className={cn(
          'group flex w-full items-center gap-2.5 rounded-xl text-left',
          wide !== undefined && 'px-1.5 py-1.5 hover:bg-surface-2',
        )}
      >
        <span
          aria-hidden
          className="grid size-9 shrink-0 place-items-center rounded-full bg-accent text-[12px] font-semibold text-accent-fg ring-2 ring-transparent transition group-hover:ring-accent/30"
        >
          {initials(label)}
        </span>
        {wide && (
          <span aria-hidden className="hidden min-w-0 lg:block">
            <span className="block truncate text-[13px] font-medium text-fg">{label}</span>
            <span className="block truncate text-xs text-subtle">{roleLabel(role)}</span>
          </span>
        )}
        <span className="sr-only">Cuenta de {label}</span>
      </DropdownTrigger>
      <DropdownContent side={side} align="end" className="w-60">
        <div className="px-2.5 py-2">
          <p className="truncate text-[13px] font-medium">{label}</p>
          <p className="truncate text-xs text-muted">
            {name ? `${email} · ` : ''}
            {roleLabel(role)}
          </p>
        </div>
        <DropdownSeparator />
        <DropdownItem asChild>
          <Link href={profileHref}>
            <UserRound /> Perfil
          </Link>
        </DropdownItem>
        <DropdownSeparator />
        <DropdownLabel>Tema</DropdownLabel>
        <DropdownRadioGroup value={theme} onValueChange={(v) => start(() => setTheme(v))}>
          <DropdownRadioItem value="dark">
            <Moon className="size-4 text-muted" /> Oscuro
          </DropdownRadioItem>
          <DropdownRadioItem value="light">
            <Sun className="size-4 text-muted" /> Claro
          </DropdownRadioItem>
          <DropdownRadioItem value="system">
            <Monitor className="size-4 text-muted" /> Sistema
          </DropdownRadioItem>
        </DropdownRadioGroup>
        <DropdownSeparator />
        <DropdownItem onSelect={() => start(() => signOut())}>
          <LogOut /> Cerrar sesión
        </DropdownItem>
      </DropdownContent>
    </Dropdown>
  )
}
