'use client'

import { FileText, HandCoins } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'

const ITEMS = [
  { href: '/portal', label: 'Facturas', icon: FileText },
  { href: '/portal/payments', label: 'Pagos', icon: HandCoins },
]

export function PortalNav() {
  const pathname = usePathname()
  return (
    <nav aria-label="Portal" className="flex items-center gap-1">
      {ITEMS.map(({ href, label, icon: Icon }) => {
        const active =
          href === '/portal' ? pathname === href || pathname.startsWith('/portal/invoices') : pathname === href
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'flex h-9 items-center gap-2 rounded-[10px] px-3 text-[13px] font-medium transition-colors',
              active ? 'bg-surface-2 text-fg' : 'text-muted hover:text-fg',
            )}
          >
            <Icon className="size-4" aria-hidden /> {label}
          </Link>
        )
      })}
    </nav>
  )
}
