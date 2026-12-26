import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { RatesManager } from '@/components/settings/rates-manager'
import { can } from '@/lib/permissions'
import { getActiveCurrencies, getExchangeRates } from '@/server/queries'
import { requireAppContext } from '@/server/session'

export const metadata: Metadata = { title: 'Monedas y tasas' }

export default async function CurrenciesPage() {
  const { org, businesses } = await requireAppContext()
  const isOwner = org.role === 'owner'
  if (!isOwner && !businesses.some((b) => can(b.permissions, 'fx.read'))) notFound()
  const [currencies, rates] = await Promise.all([getActiveCurrencies(), getExchangeRates(org.id)])
  return (
    <RatesManager
      orgId={org.id}
      today={org.today}
      reportingCurrency={org.reporting_currency}
      currencies={currencies}
      rates={rates}
      canReport={businesses.some((b) => can(b.permissions, 'analytics.read'))}
      canOverride={isOwner || businesses.some((b) => can(b.permissions, 'fx.override'))}
    />
  )
}
