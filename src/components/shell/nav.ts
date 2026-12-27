import type { Icon } from '@phosphor-icons/react'
import { ArrowsLeftRightIcon } from '@phosphor-icons/react/dist/csr/ArrowsLeftRight'
import { ChartLineUpIcon } from '@phosphor-icons/react/dist/csr/ChartLineUp'
import { FileTextIcon } from '@phosphor-icons/react/dist/csr/FileText'
import { GearSixIcon } from '@phosphor-icons/react/dist/csr/GearSix'
import { ListChecksIcon } from '@phosphor-icons/react/dist/csr/ListChecks'
import { SquaresFourIcon } from '@phosphor-icons/react/dist/csr/SquaresFour'
import { UsersIcon } from '@phosphor-icons/react/dist/csr/Users'
import { WalletIcon } from '@phosphor-icons/react/dist/csr/Wallet'

export type NavKey =
  'overview' | 'invoices' | 'deliverables' | 'clients' | 'expenses' | 'movements' | 'analytics' | 'settings'

export type NavItem = {
  key: NavKey
  href: string
  label: string
  icon: Icon
  /** Rutas que pertenecen a este módulo, subrutas incluidas. */
  match: string[]
  group: 'main' | 'admin'
}

/** Solo rutas construidas. Los permisos se calculan en el servidor y llegan como lista de claves visibles. */
export const NAV: NavItem[] = [
  { key: 'overview', href: '/overview', label: 'Resumen', icon: SquaresFourIcon, match: ['/overview'], group: 'main' },
  { key: 'invoices', href: '/invoices', label: 'Facturas', icon: FileTextIcon, match: ['/invoices'], group: 'main' },
  // El trabajo de cada factura, sin importes: solo aparece para quien no puede ver Facturas (D-084).
  {
    key: 'deliverables',
    href: '/deliverables',
    label: 'Entregables',
    icon: ListChecksIcon,
    match: ['/deliverables'],
    group: 'main',
  },
  { key: 'clients', href: '/clients', label: 'Clientes', icon: UsersIcon, match: ['/clients'], group: 'main' },
  { key: 'expenses', href: '/expenses', label: 'Gastos', icon: WalletIcon, match: ['/expenses'], group: 'main' },
  {
    key: 'movements',
    href: '/movements',
    label: 'Movimientos',
    icon: ArrowsLeftRightIcon,
    match: ['/movements', '/payments'],
    group: 'main',
  },
  {
    key: 'analytics',
    href: '/analytics',
    label: 'Reportes',
    icon: ChartLineUpIcon,
    match: ['/analytics'],
    group: 'main',
  },
  {
    key: 'settings',
    href: '/settings',
    label: 'Configuración',
    icon: GearSixIcon,
    match: ['/settings', '/services', '/businesses'],
    group: 'admin',
  },
]

export const navItems = (visible: NavKey[]) => NAV.filter((i) => visible.includes(i.key))

/** Trazo fino en reposo; el módulo abierto se rellena con dos tonos (D-105). */
export const iconWeight = (active: boolean) => (active ? 'duotone' : 'light')

export const isActive = (item: NavItem, pathname: string) =>
  item.match.some((m) => pathname === m || pathname.startsWith(`${m}/`))

/** Barra inferior del teléfono: cuatro destinos y «Más» con el resto. */
export function mobileItems(visible: NavKey[]) {
  const order: NavKey[] = ['overview', 'invoices', 'deliverables', 'movements', 'clients', 'expenses', 'analytics']
  const main = order.filter((k) => visible.includes(k)).slice(0, 4)
  return {
    bar: main.map((k) => NAV.find((i) => i.key === k)!),
    more: navItems(visible).filter((i) => !main.includes(i.key)),
  }
}

export const PAGE_TITLES: [string, string][] = [
  ['/overview', 'Resumen'],
  ['/invoices/new', 'Nueva factura'],
  ['/invoices/', 'Factura'],
  ['/invoices', 'Facturas'],
  ['/movements', 'Movimientos'],
  ['/payments/new', 'Registrar cobro'],
  ['/payments/reconcile', 'Conciliación'],
  ['/payments/', 'Cobro'],
  ['/payments', 'Cobros'],
  ['/expenses/new', 'Nuevo gasto'],
  ['/expenses/vendors', 'Proveedores'],
  ['/expenses/recurring', 'Gastos recurrentes'],
  ['/expenses/', 'Gasto'],
  ['/expenses', 'Gastos'],
  ['/deliverables', 'Entregables'],
  ['/clients/', 'Cliente'],
  ['/clients', 'Clientes'],
  ['/analytics/export', 'Exportar'],
  ['/analytics', 'Reportes'],
  ['/services', 'Configuración'],
  ['/businesses', 'Configuración'],
  ['/settings', 'Configuración'],
]

export function pageTitle(pathname: string) {
  return PAGE_TITLES.find(([prefix]) => pathname === prefix || pathname.startsWith(prefix))?.[1] ?? ''
}
