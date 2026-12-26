import {
  ArrowLeftRight,
  ChartNoAxesCombined,
  Contact,
  FileText,
  LayoutGrid,
  ListChecks,
  Receipt,
  Settings,
  type LucideIcon,
} from 'lucide-react'

export type NavKey =
  'overview' | 'invoices' | 'deliverables' | 'clients' | 'expenses' | 'movements' | 'analytics' | 'settings'

export type NavItem = {
  key: NavKey
  href: string
  label: string
  icon: LucideIcon
  /** Rutas que pertenecen a este módulo, subrutas incluidas. */
  match: string[]
  group: 'main' | 'admin'
}

/** Solo rutas construidas. Los permisos se calculan en el servidor y llegan como lista de claves visibles. */
export const NAV: NavItem[] = [
  { key: 'overview', href: '/overview', label: 'Resumen', icon: LayoutGrid, match: ['/overview'], group: 'main' },
  { key: 'invoices', href: '/invoices', label: 'Facturas', icon: FileText, match: ['/invoices'], group: 'main' },
  // El trabajo de cada factura, sin importes: solo aparece para quien no puede ver Facturas (D-084).
  {
    key: 'deliverables',
    href: '/deliverables',
    label: 'Entregables',
    icon: ListChecks,
    match: ['/deliverables'],
    group: 'main',
  },
  { key: 'clients', href: '/clients', label: 'Clientes', icon: Contact, match: ['/clients'], group: 'main' },
  { key: 'expenses', href: '/expenses', label: 'Gastos', icon: Receipt, match: ['/expenses'], group: 'main' },
  {
    key: 'movements',
    href: '/movements',
    label: 'Movimientos',
    icon: ArrowLeftRight,
    match: ['/movements', '/payments'],
    group: 'main',
  },
  {
    key: 'analytics',
    href: '/analytics',
    label: 'Reportes',
    icon: ChartNoAxesCombined,
    match: ['/analytics'],
    group: 'main',
  },
  {
    key: 'settings',
    href: '/settings',
    label: 'Configuración',
    icon: Settings,
    match: ['/settings', '/services', '/businesses'],
    group: 'admin',
  },
]

export const navItems = (visible: NavKey[]) => NAV.filter((i) => visible.includes(i.key))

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
