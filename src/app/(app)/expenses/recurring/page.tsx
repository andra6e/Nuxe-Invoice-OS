import { ChevronLeft } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { RecurringManager } from '@/components/expenses/recurring-manager'
import { can } from '@/lib/permissions'
import { getExpenseOptions, listRecurringExpenses } from '@/server/queries'
import { requireAppContext } from '@/server/session'
import type { ExpenseOptions } from '@/server/types'

export const metadata: Metadata = { title: 'Gastos recurrentes' }

export default async function RecurringPage() {
  const { org, businesses, scope } = await requireAppContext()
  const readable = businesses.filter((b) => can(b.permissions, 'expenses.read'))
  if (readable.length === 0) notFound()
  const scoped = scope && readable.some((b) => b.id === scope.id) ? scope : null
  const shown = scoped ? readable.filter((b) => b.id === scoped.id) : readable
  const writable = shown.filter((b) => b.active && can(b.permissions, 'expenses.write'))

  const [items, options] = await Promise.all([
    listRecurringExpenses(org.id, scoped?.id),
    Promise.all(writable.map((b) => getExpenseOptions(b.id))),
  ])

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <Link href="/expenses" className="inline-flex items-center gap-1 text-[13px] text-muted hover:text-fg">
        <ChevronLeft className="size-4" aria-hidden /> Gastos
      </Link>
      <RecurringManager
        organizationId={org.id}
        scopeId={scoped?.id ?? null}
        items={items}
        businesses={shown.map((b) => ({ id: b.id, name: b.name, accent: b.accent }))}
        options={options.filter((o): o is ExpenseOptions => !!o)}
      />
    </div>
  )
}
