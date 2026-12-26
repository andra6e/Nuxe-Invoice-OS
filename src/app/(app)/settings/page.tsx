import { ArrowRight } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { SETTINGS_LINKS } from '@/components/settings/settings-links'
import { IconBox, Panel } from '@/components/ui/panel'
import { can } from '@/lib/permissions'
import { requireAppContext } from '@/server/session'
import { settingsFor } from '@/server/settings-nav'

export const metadata: Metadata = { title: 'Configuración' }

/** Atajos a cada parte de la ficha de un negocio. */
const SECTIONS = [
  ['datos', 'Datos y condiciones de pago'],
  ['bancos', 'Métodos de pago y datos bancarios'],
  ['numeracion', 'Numeración'],
  ['impuestos', 'Impuestos'],
  ['categorias', 'Categorías de gasto'],
] as const

export default async function SettingsPage() {
  const context = await requireAppContext()
  const allowed = settingsFor(context)
  const links = SETTINGS_LINKS.filter((l) => allowed.includes(l.href))
  const editable = context.businesses.filter((b) => can(b.permissions, 'business.settings'))

  return (
    <div className="space-y-6">
      {[...new Set(links.map((l) => l.group))].map((group, g) => (
        <section key={group} aria-labelledby={`cfg-${g}`} className="rise" style={{ ['--i' as string]: g }}>
          <h2 id={`cfg-${g}`} className="mb-2 px-1 text-[13px] font-medium text-muted">
            {group}
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {links
              .filter((l) => l.group === group)
              .map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    className="lift group flex h-full items-center gap-3 rounded-[14px] border border-border bg-surface px-4 py-3.5"
                  >
                    <IconBox>
                      <l.icon />
                    </IconBox>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[14px] font-medium text-fg">{l.label}</span>
                      <span className="block text-xs text-muted">{l.hint}</span>
                    </span>
                    <ArrowRight
                      className="size-4 shrink-0 text-subtle transition-transform group-hover:translate-x-0.5"
                      aria-hidden
                    />
                  </Link>
                </li>
              ))}
          </ul>
          {group === 'Empresa' && editable.length > 0 && (
            <div className="mt-3 grid gap-3 lg:grid-cols-2">
              {editable.map((b) => (
                <Panel key={b.id} className="px-4 py-3.5">
                  <p className="flex items-center gap-2 text-[14px] font-medium text-fg">
                    <span aria-hidden className="size-2.5 rounded-full" style={{ background: b.accent }} />
                    {b.name}
                  </p>
                  <ul className="mt-2 flex flex-wrap gap-1.5">
                    {SECTIONS.filter(
                      ([id]) => id !== 'numeracion' || can(b.permissions, 'invoice_sequence.manage'),
                    ).map(([id, label]) => (
                      <li key={id}>
                        <Link
                          href={`/businesses/${b.slug}/settings#${id}`}
                          className="block rounded-lg border border-border px-2.5 py-1 text-xs text-muted transition-colors hover:border-border-strong hover:bg-surface-2 hover:text-fg"
                        >
                          {label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </Panel>
              ))}
            </div>
          )}
        </section>
      ))}
    </div>
  )
}
