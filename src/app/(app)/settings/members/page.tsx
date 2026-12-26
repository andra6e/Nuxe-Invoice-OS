import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { MembersManager } from '@/components/settings/members-manager'
import { can } from '@/lib/permissions'
import { getMembers } from '@/server/queries'
import { requireAppContext } from '@/server/session'

export const metadata: Metadata = { title: 'Equipo' }

export default async function MembersPage() {
  const { org, businesses } = await requireAppContext()
  if (!can(org.permissions, 'members.manage')) notFound()
  const data = await getMembers(org.id)
  return (
    <div className="max-w-4xl">
      <MembersManager
        orgId={org.id}
        timezone={org.timezone}
        data={data}
        businesses={businesses.map((b) => ({ id: b.id, name: b.name }))}
      />
    </div>
  )
}
