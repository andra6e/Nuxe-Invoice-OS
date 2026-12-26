import { Package } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ServicesManager } from '@/components/services/services-manager'
import { Panel, PanelHeader } from '@/components/ui/panel'
import { can } from '@/lib/permissions'
import { cn } from '@/lib/utils'
import { getActiveCurrencies, listServices } from '@/server/queries'
import { requireAppContext } from '@/server/session'

export const metadata: Metadata = { title: 'Servicios' }

export default async function ServicesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const { businesses, scope } = await requireAppContext()
  const readable = businesses.filter((b) => can(b.permissions, 'services.read_basic'))
  if (readable.length === 0) notFound()

  const sp = await searchParams
  const slug = Array.isArray(sp.negocio) ? sp.negocio[0] : sp.negocio
  // Negocio pedido en la URL; si no, el del selector de alcance; si no, el primero.
  const business = readable.find((b) => b.slug === slug) ?? readable.find((b) => b.id === scope?.id) ?? readable[0]!
  const [catalog, currencies] = await Promise.all([listServices(business.id), getActiveCurrencies()])

  return (
    <Panel>
      <PanelHeader
        icon={<Package />}
        title="Servicios"
        description={`Catálogo de ${business.name}. El precio sugerido no obliga: cada factura puede usar otro.`}
      />
      {readable.length > 1 && (
        <nav aria-label="Negocio" className="flex flex-wrap gap-1.5 px-5 pb-3">
          {readable.map((b) => {
            const active = b.id === business.id
            return (
              <Link
                key={b.id}
                href={`/services?negocio=${b.slug}`}
                aria-current={active ? 'page' : undefined}
                scroll={false}
                className={cn(
                  'inline-flex items-center gap-2 rounded-[10px] border px-3 py-1.5 text-[13px] transition-colors',
                  active
                    ? 'border-border-strong bg-surface-2 text-fg'
                    : 'border-border text-muted hover:bg-surface-2 hover:text-fg',
                )}
              >
                <span aria-hidden className="size-2 rounded-full" style={{ background: b.accent }} />
                {b.name}
              </Link>
            )
          })}
        </nav>
      )}
      <ServicesManager
        key={business.id}
        businessId={business.id}
        baseCurrency={business.base_currency}
        catalog={catalog}
        currencies={currencies}
      />
    </Panel>
  )
}
