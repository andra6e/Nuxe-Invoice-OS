import {
  Building2,
  Coins,
  Contact,
  Download,
  History,
  MessageSquareText,
  Package,
  Upload,
  UserRound,
  Users,
  Warehouse,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export type SettingsLink = { href: string; label: string; hint: string; group: string; icon: LucideIcon }

/** Todo lo que se configura, en un solo sitio. Qué enlaces ve cada persona se decide en src/server/settings-nav.ts. */
export const SETTINGS_LINKS: SettingsLink[] = [
  {
    href: '/settings/profile',
    label: 'Perfil y preferencias',
    hint: 'Nombre, contraseña y tema',
    group: 'Cuenta',
    icon: UserRound,
  },
  {
    href: '/settings/organization',
    label: 'Organización',
    hint: 'Nombre, zona horaria y moneda principal',
    group: 'Empresa',
    icon: Warehouse,
  },
  {
    href: '/businesses',
    label: 'Negocios',
    hint: 'Datos bancarios, numeración, impuestos y categorías',
    group: 'Empresa',
    icon: Building2,
  },
  {
    href: '/settings/members',
    label: 'Usuarios y permisos',
    hint: 'Equipo, roles e invitaciones',
    group: 'Empresa',
    icon: Users,
  },
  {
    href: '/services',
    label: 'Servicios',
    hint: 'Catálogo, precios y servicio principal',
    group: 'Facturación',
    icon: Package,
  },
  {
    href: '/settings/currencies',
    label: 'Monedas y tasas',
    hint: 'Tasas de cambio automáticas y manuales',
    group: 'Facturación',
    icon: Coins,
  },
  {
    href: '/settings/messages',
    label: 'Mensajes de factura',
    hint: 'Textos de WhatsApp y correo de cada negocio',
    group: 'Facturación',
    icon: MessageSquareText,
  },
  {
    href: '/clients?tipo=agency',
    label: 'Agencias y clientes finales',
    hint: 'Quién paga y para quién es el trabajo',
    group: 'Facturación',
    icon: Contact,
  },
  { href: '/settings/import', label: 'Importar', hint: 'Notion y sistema anterior', group: 'Datos', icon: Upload },
  {
    href: '/analytics/exports',
    label: 'Exportar',
    hint: 'Archivos CSV y Excel para el contador',
    group: 'Datos',
    icon: Download,
  },
  { href: '/settings/audit', label: 'Auditoría', hint: 'Quién cambió qué y cuándo', group: 'Datos', icon: History },
]
