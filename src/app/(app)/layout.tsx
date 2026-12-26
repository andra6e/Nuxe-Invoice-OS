import { AppFrame } from '@/components/shell/app-frame'
import type { NavItem } from '@/components/shell/nav'
import { can } from '@/lib/permissions'
import { requireAppContext } from '@/server/session'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { me, org, businesses, scope } = await requireAppContext()

  const visible: NavItem['key'][] = ['overview']
  if (businesses.some((b) => can(b.permissions, 'invoices.read') && can(b.permissions, 'invoices.read_amounts')))
    visible.push('invoices')
  if (businesses.some((b) => can(b.permissions, 'payments.read'))) visible.push('payments')
  if (businesses.some((b) => can(b.permissions, 'expenses.read'))) visible.push('expenses')
  if (businesses.some((b) => can(b.permissions, 'analytics.read'))) visible.push('analytics')
  if (businesses.some((b) => can(b.permissions, 'invoices.read_deliverables'))) visible.push('deliverables')
  if (businesses.some((b) => can(b.permissions, 'clients.read_basic'))) visible.push('clients')
  if (businesses.some((b) => can(b.permissions, 'services.read_basic'))) visible.push('services')
  visible.push('businesses')
  if (can(org.permissions, 'members.manage')) visible.push('members')
  if (org.role === 'owner' || businesses.some((b) => can(b.permissions, 'fx.read'))) visible.push('currencies')

  return (
    <AppFrame
      visible={visible}
      orgName={org.name}
      scopeId={scope?.id ?? null}
      user={{
        name: me.profile?.full_name ?? null,
        email: me.email,
        role: org.role,
        theme: me.profile?.theme ?? 'dark',
      }}
      businesses={businesses.map((b) => ({
        id: b.id,
        name: b.name,
        slug: b.slug,
        accent: b.accent,
        active: b.active,
        canEdit: can(b.permissions, 'business.settings'),
      }))}
    >
      {children}
    </AppFrame>
  )
}
