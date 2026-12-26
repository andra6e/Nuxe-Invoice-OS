import { ChevronLeft } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { VendorsManager } from '@/components/expenses/vendors-manager'
import { can } from '@/lib/permissions'
import { listVendors } from '@/server/queries'
import { requireAppContext } from '@/server/session'

export const metadata: Metadata = { title: 'Proveedores' }

export default async function VendorsPage() {
  const { businesses, scope } = await requireAppContext()
  const readable = businesses.filter((b) => can(b.permissions, 'expenses.read'))
  if (readable.length === 0) notFound()
  const shown = scope && readable.some((b) => b.id === scope.id) ? readable.filter((b) => b.id === scope.id) : readable
  const vendors = await listVendors(shown.map((b) => b.id))

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Link href="/expenses" className="inline-flex items-center gap-1 text-[13px] text-muted hover:text-fg">
        <ChevronLeft className="size-4" aria-hidden /> Gastos
      </Link>
      <VendorsManager
        vendors={vendors}
        businesses={shown.map((b) => ({
          id: b.id,
          name: b.name,
          accent: b.accent,
          canWrite: b.active && can(b.permissions, 'expenses.write'),
        }))}
      />
    </div>
  )
}
