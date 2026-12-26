import { SettingsTabs } from '@/components/settings/settings-tabs'
import { can } from '@/lib/permissions'
import { requireAppContext } from '@/server/session'

export default async function SettingsLayout({ children }: { children: React.ReactNode }) {
  const { org, businesses } = await requireAppContext()
  const tabs = [{ href: '/settings/profile', label: 'Perfil' }]
  if (can(org.permissions, 'org.manage')) tabs.push({ href: '/settings/organization', label: 'Organización' })
  if (can(org.permissions, 'members.manage')) tabs.push({ href: '/settings/members', label: 'Equipo' })
  if (org.role === 'owner' || businesses.some((b) => can(b.permissions, 'fx.read')))
    tabs.push({ href: '/settings/currencies', label: 'Monedas y tasas' })
  if (org.role === 'owner' || businesses.some((b) => can(b.permissions, 'audit.read')))
    tabs.push({ href: '/settings/audit', label: 'Auditoría' })
  if (businesses.some((b) => can(b.permissions, 'import.run')))
    tabs.push({ href: '/settings/import', label: 'Importar' })
  return (
    <div className="space-y-4">
      <SettingsTabs tabs={tabs} />
      {children}
    </div>
  )
}
