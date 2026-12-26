import { ArrowRight, Building2 } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
import { NewBusinessDialog } from '@/components/businesses/new-business-dialog'
import { Badge } from '@/components/ui/badge'
import { EmptyState } from '@/components/ui/empty-state'
import { Panel, PanelHeader } from '@/components/ui/panel'
import { can } from '@/lib/permissions'
import { getActiveCurrencies } from '@/server/queries'
import { requireAppContext } from '@/server/session'

export const metadata: Metadata = { title: 'Negocios' }

export default async function BusinessesPage() {
  const { org, businesses } = await requireAppContext()
  const canCreate = can(org.permissions, 'business.create')
  const currencies = canCreate ? await getActiveCurrencies() : []

  return (
    <Panel>
      <PanelHeader
        icon={<Building2 />}
        title="Negocios"
        description={`${businesses.length} ${businesses.length === 1 ? 'negocio' : 'negocios'} en ${org.name}`}
        actions={
          canCreate && (
            <Suspense>
              <NewBusinessDialog orgId={org.id} currencies={currencies} />
            </Suspense>
          )
        }
      />
      {businesses.length === 0 ? (
        <EmptyState
          icon={<Building2 />}
          title="Sin negocios todavía"
          description={
            canCreate
              ? 'Crea el primero con el botón «Nuevo negocio».'
              : 'Cuando te den acceso a un negocio aparecerá aquí.'
          }
        />
      ) : (
        <ul className="grid gap-3 px-5 pb-5 md:grid-cols-2">
          {businesses.map((b) => {
            const editable = can(b.permissions, 'business.settings')
            const body = (
              <>
                <span aria-hidden className="mt-1 size-3 shrink-0 rounded-full" style={{ background: b.accent }} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className="truncate text-[15px] font-medium text-fg">{b.name}</span>
                    {!b.active && <Badge>Inactivo</Badge>}
                  </span>
                  <span className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
                    <span>
                      Prefijo <span className="font-mono text-fg">{b.invoice_prefix}</span>
                    </span>
                    <span>
                      Moneda <span className="text-fg">{b.base_currency}</span>
                    </span>
                    <span>
                      Plazo <span className="num text-fg">{b.default_due_days} días</span>
                    </span>
                    <span>
                      {b.payment_instructions.length === 0
                        ? 'Sin métodos de pago'
                        : `${b.payment_instructions.length} ${b.payment_instructions.length === 1 ? 'método' : 'métodos'} de pago`}
                    </span>
                  </span>
                </span>
                {editable && (
                  <ArrowRight
                    className="mt-1 size-4 text-subtle transition-transform group-hover:translate-x-0.5"
                    aria-hidden
                  />
                )}
              </>
            )
            return (
              <li key={b.id}>
                {editable ? (
                  <Link
                    href={`/businesses/${b.slug}/settings`}
                    className="group flex items-start gap-3 rounded-xl border border-border bg-surface-2/40 px-4 py-3.5 transition-colors hover:border-border-strong hover:bg-surface-2"
                  >
                    {body}
                  </Link>
                ) : (
                  <div className="flex items-start gap-3 rounded-xl border border-border bg-surface-2/40 px-4 py-3.5">
                    {body}
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </Panel>
  )
}
