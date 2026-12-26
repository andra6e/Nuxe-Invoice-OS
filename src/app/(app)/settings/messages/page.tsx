import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { MessagesEditor } from '@/components/settings/messages-editor'
import { Panel, PanelHeader } from '@/components/ui/panel'
import { can } from '@/lib/permissions'
import { cn } from '@/lib/utils'
import { first, type RawParams } from '@/server/report-params'
import { requireAppContext } from '@/server/session'

export const metadata: Metadata = { title: 'Mensajes de factura' }

export default async function MessagesPage({ searchParams }: { searchParams: Promise<RawParams> }) {
  const { businesses, scope } = await requireAppContext()
  const editable = businesses.filter((b) => can(b.permissions, 'business.settings'))
  if (editable.length === 0) notFound()
  const asked = first((await searchParams).negocio)
  const business = editable.find((b) => b.slug === asked) ?? editable.find((b) => b.id === scope?.id) ?? editable[0]!

  return (
    <Panel>
      <PanelHeader title="Mensajes de factura" description="Lo que recibe el cliente al compartir una factura." />
      {editable.length > 1 && (
        <nav aria-label="Negocio" className="flex flex-wrap gap-1.5 px-5 pb-4">
          {editable.map((b) => (
            <Link
              key={b.id}
              href={`/settings/messages?negocio=${b.slug}`}
              aria-current={b.id === business.id ? 'page' : undefined}
              className={cn(
                'inline-flex h-8 items-center gap-2 rounded-[10px] border px-3 text-[13px] transition-colors',
                b.id === business.id
                  ? 'border-border-strong bg-surface-3 text-fg'
                  : 'border-border text-muted hover:text-fg',
              )}
            >
              <span aria-hidden className="size-2 rounded-full" style={{ background: b.accent }} />
              {b.name}
            </Link>
          ))}
        </nav>
      )}
      {/* Otro negocio es otro formulario: nada de lo escrito pasa de uno a otro. */}
      <MessagesEditor
        key={business.id}
        business={{
          id: business.id,
          name: business.name,
          invoice_prefix: business.invoice_prefix,
          base_currency: business.base_currency,
          messages: business.messages,
        }}
      />
    </Panel>
  )
}
