import 'server-only'
import { can } from '@/lib/permissions'
import type { requireAppContext } from './session'

type Context = Awaited<ReturnType<typeof requireAppContext>>

/** Rutas de configuración que la persona puede abrir. Cada página vuelve a comprobar su permiso. */
export function settingsFor({ org, businesses }: Pick<Context, 'org' | 'businesses'>): string[] {
  const some = (p: Parameters<typeof can>[1]) => businesses.some((b) => can(b.permissions, p))
  const owner = org.role === 'owner'
  return [
    '/settings/profile',
    can(org.permissions, 'org.manage') && '/settings/organization',
    '/businesses',
    can(org.permissions, 'members.manage') && '/settings/members',
    some('services.read_basic') && '/services',
    (owner || some('fx.read')) && '/settings/currencies',
    some('business.settings') && '/settings/messages',
    some('clients.read_basic') && '/clients?tipo=agency',
    some('import.run') && '/settings/import',
    some('analytics.export') && '/analytics/exports',
    (owner || some('audit.read')) && '/settings/audit',
  ].filter((x) => typeof x === 'string')
}
