import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { OrganizationForm } from '@/components/settings/organization-form'
import { can } from '@/lib/permissions'
import { getActiveCurrencies } from '@/server/queries'
import { requireAppContext } from '@/server/session'

export const metadata: Metadata = { title: 'Organización' }

export default async function OrganizationPage() {
  const { org } = await requireAppContext()
  if (!can(org.permissions, 'org.manage')) notFound()
  const currencies = await getActiveCurrencies()
  return (
    <div className="max-w-4xl">
      <OrganizationForm org={org} currencies={currencies} />
    </div>
  )
}
