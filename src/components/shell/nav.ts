import {
  Building2,
  ChartNoAxesCombined,
  Coins,
  Contact,
  FileText,
  HandCoins,
  LayoutGrid,
  ListChecks,
  Package,
  Receipt,
  Settings,
  Users,
  type LucideIcon,
} from 'lucide-react'

export type NavItem = {
  href: string
  label: string
  icon: LucideIcon
  /** Coincide también con subrutas. */
  match: string
  /** Permiso necesario; se calcula en el servidor y llega como lista de rutas visibles. */
  key:
    | 'overview'
    | 'analytics'
    | 'invoices'
    | 'deliverables'
    | 'payments'
    | 'expenses'
    | 'clients'
    | 'services'
    | 'businesses'
    | 'members'
    | 'currencies'
    | 'settings'
  /** En móvil la barra inferior solo lleva lo diario; el resto queda en Ajustes y en la paleta. */
  mobile?: boolean
}

/** Solo rutas construidas. Cada fase agrega las suyas. */
export const NAV_MAIN: NavItem[] = [
  { key: 'overview', href: '/overview', label: 'Resumen', icon: LayoutGrid, match: '/overview', mobile: true },
  { key: 'invoices', href: '/invoices', label: 'Facturas', icon: FileText, match: '/invoices', mobile: true },
  { key: 'payments', href: '/payments', label: 'Pagos', icon: HandCoins, match: '/payments', mobile: true },
  { key: 'expenses', href: '/expenses', label: 'Gastos', icon: Receipt, match: '/expenses' },
  { key: 'analytics', href: '/analytics', label: 'Analítica', icon: ChartNoAxesCombined, match: '/analytics' },
  { key: 'deliverables', href: '/deliverables', label: 'Entregables', icon: ListChecks, match: '/deliverables' },
  { key: 'clients', href: '/clients', label: 'Clientes', icon: Contact, match: '/clients', mobile: true },
  { key: 'services', href: '/services', label: 'Servicios', icon: Package, match: '/services' },
  { key: 'businesses', href: '/businesses', label: 'Negocios', icon: Building2, match: '/businesses' },
  { key: 'members', href: '/settings/members', label: 'Equipo', icon: Users, match: '/settings/members' },
  { key: 'currencies', href: '/settings/currencies', label: 'Monedas', icon: Coins, match: '/settings/currencies' },
]

export const NAV_SETTINGS: NavItem = {
  key: 'settings',
  href: '/settings/profile',
  label: 'Ajustes',
  icon: Settings,
  match: '/settings',
}

/**
 * Destinos de la barra inferior (máximo cinco con Ajustes). Entregables solo entra para quien
 * no ve Facturas, que es su pantalla de trabajo.
 */
export function mobileItems(visible: NavItem['key'][]) {
  const main = NAV_MAIN.filter(
    (i) => visible.includes(i.key) && (i.mobile || (i.key === 'deliverables' && !visible.includes('invoices'))),
  )
  return [...main, NAV_SETTINGS]
}

export const PAGE_TITLES: [string, string][] = [
  ['/overview', 'Resumen'],
  ['/invoices/new', 'Nueva factura'],
  ['/invoices/', 'Factura'],
  ['/invoices', 'Facturas'],
  ['/payments/new', 'Registrar cobro'],
  ['/payments/reconcile', 'Conciliación'],
  ['/payments/', 'Pago'],
  ['/payments', 'Pagos'],
  ['/expenses/new', 'Nuevo gasto'],
  ['/expenses/vendors', 'Proveedores'],
  ['/expenses/recurring', 'Gastos recurrentes'],
  ['/expenses/', 'Gasto'],
  ['/expenses', 'Gastos'],
  ['/deliverables', 'Entregables'],
  ['/clients/', 'Cliente'],
  ['/clients', 'Clientes'],
  ['/services', 'Servicios'],
  ['/businesses/', 'Negocio'],
  ['/businesses', 'Negocios'],
  ['/analytics/currencies', 'Consolidación por moneda'],
  ['/analytics/receivables', 'Cuentas por cobrar y pagar'],
  ['/analytics/detail', 'Detalle del reporte'],
  ['/analytics', 'Analítica'],
  ['/settings/members', 'Equipo'],
  ['/settings/currencies', 'Monedas y tasas'],
  ['/settings/organization', 'Organización'],
  ['/settings/profile', 'Perfil'],
  ['/settings', 'Ajustes'],
]

export function pageTitle(pathname: string) {
  return PAGE_TITLES.find(([prefix]) => pathname === prefix || pathname.startsWith(prefix))?.[1] ?? ''
}

export function isActive(item: NavItem, pathname: string, all: NavItem[]) {
  if (!(pathname === item.match || pathname.startsWith(item.match + '/'))) return false
  // Si otra entrada coincide con un prefijo más largo, gana ella (Ajustes vs. Equipo).
  return !all.some(
    (o) =>
      o !== item && o.match.length > item.match.length && (pathname === o.match || pathname.startsWith(o.match + '/')),
  )
}
