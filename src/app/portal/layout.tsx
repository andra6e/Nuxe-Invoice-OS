import type { Metadata } from 'next'
import Link from 'next/link'
import { PortalNav } from '@/components/portal/portal-nav'
import { Logo } from '@/components/shell/sidebar'
import { UserMenu } from '@/components/shell/user-menu'
import { Toaster } from '@/components/ui/toast'
import { requirePortal } from '@/server/session'

export const metadata: Metadata = {
  title: { default: 'Portal', template: '%s · Portal' },
  description: 'Tus facturas, pagos y saldo',
  robots: { index: false, follow: false },
}

/** Portal de clientes: sin el menú, los negocios ni la búsqueda de la aplicación interna. */
export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const me = await requirePortal()
  return (
    <Toaster>
      <header className="sticky top-0 z-30 border-b border-border bg-bg/85 pt-[env(safe-area-inset-top)] backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-5xl items-center gap-3 px-4 md:px-6">
          <Link href="/portal" aria-label="Ir a mis facturas">
            <Logo />
          </Link>
          <div className="min-w-0 flex-1">
            <PortalNav />
          </div>
          <UserMenu
            name={me.profile?.full_name ?? null}
            email={me.email}
            role="client_viewer"
            theme={me.profile?.theme ?? 'dark'}
            side="bottom"
            profileHref="/portal/cuenta"
          />
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl px-4 pt-6 pb-16 md:px-6">{children}</main>
    </Toaster>
  )
}
