'use client'

import {
  Building2,
  CornerDownLeft,
  FilePlus2,
  HandCoins,
  Monitor,
  Moon,
  Receipt,
  Search,
  Sun,
  type LucideIcon,
} from 'lucide-react'
import { Dialog as D } from 'radix-ui'
import { useRouter } from 'next/navigation'
import * as React from 'react'
import { cn } from '@/lib/utils'
import { setTheme } from '@/server/actions/context'
import { NAV_MAIN, NAV_SETTINGS, type NavItem } from './nav'

type Command = { id: string; label: string; group: string; icon: LucideIcon; keywords?: string; run: () => void }

const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')

/** Paleta Ctrl/⌘+K: navegación y acciones rápidas. Solo ofrece destinos que existen y que el usuario puede abrir. */
export function CommandPalette({
  visible,
  businesses,
  open,
  onOpenChange,
}: {
  visible: NavItem['key'][]
  businesses: { slug: string; name: string; canEdit: boolean }[]
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const router = useRouter()
  const [query, setQuery] = React.useState('')
  const [index, setIndex] = React.useState(0)
  const listId = React.useId()

  React.useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        onOpenChange(!open)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onOpenChange])

  const commands = React.useMemo<Command[]>(() => {
    const go = (href: string) => () => {
      onOpenChange(false)
      router.push(href)
    }
    const theme = (t: string) => () => {
      onOpenChange(false)
      void setTheme(t)
    }
    const pages = [...NAV_MAIN.filter((i) => visible.includes(i.key)), NAV_SETTINGS].map<Command>((i) => ({
      id: i.href,
      label: i.label,
      group: 'Ir a',
      icon: i.icon,
      run: go(i.href),
    }))
    const extra: Command[] = [
      ...(visible.includes('invoices')
        ? [
            {
              id: '/invoices/new',
              label: 'Nueva factura',
              group: 'Acciones',
              icon: FilePlus2,
              keywords: 'crear facturar emitir',
              run: go('/invoices/new'),
            },
          ]
        : []),
      ...(visible.includes('payments')
        ? [
            {
              id: '/payments/new',
              label: 'Registrar cobro',
              group: 'Acciones',
              icon: HandCoins,
              keywords: 'pago abono cobrar recibir dinero',
              run: go('/payments/new'),
            },
          ]
        : []),
      ...(visible.includes('expenses')
        ? [
            {
              id: '/expenses/new',
              label: 'Nuevo gasto',
              group: 'Acciones',
              icon: Receipt,
              keywords: 'gasto egreso proveedor pagar',
              run: go('/expenses/new'),
            },
            {
              id: '/expenses/vendors',
              label: 'Proveedores',
              group: 'Ir a',
              icon: Receipt,
              keywords: 'proveedor gastos',
              run: go('/expenses/vendors'),
            },
          ]
        : []),
      {
        id: '/settings/organization',
        label: 'Organización',
        group: 'Ir a',
        icon: NAV_SETTINGS.icon,
        keywords: 'ajustes empresa',
        run: go('/settings/organization'),
      },
    ]
    const biz = businesses
      .filter((b) => b.canEdit)
      .map<Command>((b) => ({
        id: `biz-${b.slug}`,
        label: `Configurar ${b.name}`,
        group: 'Negocios',
        icon: Building2,
        keywords: 'prefijo moneda métodos pago',
        run: go(`/businesses/${b.slug}/settings`),
      }))
    const themes: Command[] = [
      { id: 't-dark', label: 'Tema oscuro', group: 'Preferencias', icon: Moon, run: theme('dark') },
      { id: 't-light', label: 'Tema claro', group: 'Preferencias', icon: Sun, run: theme('light') },
      { id: 't-system', label: 'Tema del sistema', group: 'Preferencias', icon: Monitor, run: theme('system') },
    ]
    return [...pages, ...extra, ...biz, ...themes]
  }, [visible, businesses, router, onOpenChange])

  const filtered = React.useMemo(() => {
    const q = normalize(query.trim())
    if (!q) return commands
    return commands.filter((c) => normalize(`${c.label} ${c.group} ${c.keywords ?? ''}`).includes(q))
  }, [commands, query])

  const active = Math.min(index, Math.max(filtered.length - 1, 0))

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setIndex(Math.min(active + 1, filtered.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setIndex(Math.max(active - 1, 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      filtered[active]?.run()
    }
  }

  let lastGroup = ''
  return (
    <D.Root
      open={open}
      onOpenChange={(o) => {
        onOpenChange(o)
        setIndex(0)
        if (!o) setQuery('')
      }}
    >
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-50 bg-black/50 data-[state=open]:animate-[dlg-fade_140ms_ease-out]" />
        <D.Content
          className="fixed top-[12vh] left-1/2 z-50 w-[calc(100vw-2rem)] max-w-xl -translate-x-1/2 overflow-hidden rounded-[16px] border border-border bg-surface shadow-pop outline-none data-[state=open]:animate-[pop-in_160ms_var(--ease-out)]"
          onKeyDown={onKeyDown}
        >
          <D.Title className="sr-only">Buscar y navegar</D.Title>
          <D.Description className="sr-only">
            Escribe para filtrar; flechas para moverte; Enter para abrir.
          </D.Description>
          <div className="flex items-center gap-2.5 border-b border-border px-4">
            <Search className="size-4 text-subtle" aria-hidden />
            <input
              autoFocus
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setIndex(0)
              }}
              placeholder="Buscar páginas y acciones…"
              role="combobox"
              aria-expanded
              aria-controls={listId}
              aria-activedescendant={filtered[active] ? `${listId}-${filtered[active].id}` : undefined}
              className="h-12 flex-1 bg-transparent text-sm text-fg outline-none placeholder:text-subtle"
            />
            <kbd className="rounded-md border border-border px-1.5 py-0.5 text-[11px] text-subtle">Esc</kbd>
          </div>
          <ul id={listId} role="listbox" className="max-h-[50vh] overflow-y-auto p-1.5">
            {filtered.length === 0 && (
              <li className="px-3 py-8 text-center text-[13px] text-muted">Sin resultados para «{query}»</li>
            )}
            {filtered.map((c, i) => {
              const header = c.group !== lastGroup ? c.group : null
              lastGroup = c.group
              const Icon = c.icon
              return (
                <React.Fragment key={c.id}>
                  {header && (
                    <li
                      role="presentation"
                      className="px-2.5 pt-2.5 pb-1 text-[11px] font-medium uppercase tracking-wide text-subtle"
                    >
                      {header}
                    </li>
                  )}
                  <li
                    id={`${listId}-${c.id}`}
                    role="option"
                    aria-selected={i === active}
                    onMouseMove={() => setIndex(i)}
                    onClick={c.run}
                    className={cn(
                      'flex cursor-default items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px]',
                      i === active ? 'bg-surface-2 text-fg' : 'text-muted',
                    )}
                  >
                    <Icon className="size-4 shrink-0" aria-hidden />
                    <span className="flex-1 truncate">{c.label}</span>
                    {i === active && <CornerDownLeft className="size-3.5 text-subtle" aria-hidden />}
                  </li>
                </React.Fragment>
              )
            })}
          </ul>
        </D.Content>
      </D.Portal>
    </D.Root>
  )
}
