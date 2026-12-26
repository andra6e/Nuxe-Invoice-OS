import { ChevronLeft } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { NumberingPanel, TaxRatesPanel } from '@/components/businesses/billing-settings'
import { BusinessSettingsForm } from '@/components/businesses/business-settings-form'
import { ExpenseCategoriesPanel, PaymentMethodsPanel } from '@/components/businesses/finance-settings'
import { can } from '@/lib/permissions'
import { getActiveCurrencies, getBillingSettings, getExpenseCategories, getPaymentMethods } from '@/server/queries'
import { requireAppContext } from '@/server/session'

export const metadata: Metadata = { title: 'Configurar negocio' }

export default async function BusinessSettingsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const { businesses } = await requireAppContext()
  const business = businesses.find((b) => b.slug === slug)
  // Sin permiso se responde igual que si no existiera: no se revela qué negocios hay.
  if (!business || !can(business.permissions, 'business.settings')) notFound()
  const [currencies, billing, methods, categories] = await Promise.all([
    getActiveCurrencies(),
    getBillingSettings(business.id),
    getPaymentMethods(business.id),
    getExpenseCategories(business.id),
  ])

  return (
    <div className="max-w-4xl space-y-4">
      <div className="flex items-center gap-3">
        <Link href="/businesses" className="inline-flex items-center gap-1 text-[13px] text-muted hover:text-fg">
          <ChevronLeft className="size-4" aria-hidden /> Negocios
        </Link>
        <span className="text-subtle">/</span>
        <span className="flex items-center gap-2 text-[13px] font-medium text-fg">
          <span aria-hidden className="size-2.5 rounded-full" style={{ background: business.accent }} />
          {business.name}
        </span>
      </div>
      <Section id="datos">
        <BusinessSettingsForm key={business.id} business={business} currencies={currencies} />
      </Section>
      <Section id="bancos">
        <PaymentMethodsPanel businessId={business.id} methods={methods} />
      </Section>
      {/* Cambiar la numeración es solo del propietario; ver el próximo número requiere ver facturas. */}
      {can(business.permissions, 'invoice_sequence.manage') && (
        <Section id="numeracion">
          <NumberingPanel businessId={business.id} prefix={business.invoice_prefix} nextNumber={billing.nextNumber} />
        </Section>
      )}
      <Section id="impuestos">
        <TaxRatesPanel businessId={business.id} taxRates={billing.taxRates} />
      </Section>
      <Section id="categorias">
        <ExpenseCategoriesPanel businessId={business.id} categories={categories} />
      </Section>
    </div>
  )
}

/** Ancla de los atajos de Configuración, por debajo del encabezado fijo. */
function Section({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <div id={id} className="scroll-mt-20">
      {children}
    </div>
  )
}
