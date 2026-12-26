import { cookies } from 'next/headers'
import { AppFrame } from '@/components/shell/app-frame'
import { can } from '@/lib/permissions'
import { requireAppContext } from '@/server/session'
import { settingsFor } from '@/server/settings-nav'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { me, org, businesses, scope } = await requireAppContext()

  const some = (p: Parameters<typeof can>[1]) => businesses.some((b) => can(b.permissions, p))
  const seesInvoices = businesses.some(
    (b) => can(b.permissions, 'invoices.read') && can(b.permissions, 'invoices.read_amounts'),
  )
  const visible = (
    [
      'overview',
      seesInvoices && 'invoices',
      !seesInvoices && some('invoices.read_deliverables') && 'deliverables',
      some('clients.read_basic') && 'clients',
      some('expenses.read') && 'expenses',
      (some('payments.read') || some('expenses.read')) && 'movements',
      some('analytics.read') && 'analytics',
      'settings',
    ] as const
  ).filter((k) => k !== false)
  const collapsed = (await cookies()).get('sf_menu')?.value === 'plegado'

  return (
    <AppFrame
      visible={visible}
      collapsed={collapsed}
      settings={settingsFor({ org, businesses })}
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
