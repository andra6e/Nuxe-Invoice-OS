import { ChevronLeft, Receipt } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { ExpenseForm } from '@/components/expenses/expense-form'
import { Panel, PanelHeader } from '@/components/ui/panel'
import { can } from '@/lib/permissions'
import { getExpenseOptions } from '@/server/queries'
import { requireAppContext } from '@/server/session'

export const metadata: Metadata = { title: 'Nuevo gasto' }

export default async function NewExpensePage({ searchParams }: { searchParams: Promise<{ negocio?: string }> }) {
  const { businesses, scope } = await requireAppContext()
  const writable = businesses.filter((b) => b.active && can(b.permissions, 'expenses.write'))
  if (writable.length === 0) notFound()

  const { negocio } = await searchParams
  const business =
    writable.find((b) => b.slug === negocio) ??
    writable.find((b) => b.id === scope?.id) ??
    (writable.length === 1 ? writable[0] : null)

  if (!business) {
    return (
      <Panel className="mx-auto max-w-xl">
        <PanelHeader icon={<Receipt />} title="Nuevo gasto" description="¿De qué negocio es el gasto?" />
        <ul className="border-t border-border">
          {writable.map((b) => (
            <li key={b.id} className="border-b border-border last:border-0">
              <Link
                href={`/expenses/new?negocio=${b.slug}`}
                className="flex items-center gap-3 px-5 py-4 text-[13px] font-medium text-fg hover:bg-surface-2/50"
              >
                <span aria-hidden className="size-2.5 rounded-full" style={{ background: b.accent }} />
                {b.name}
              </Link>
            </li>
          ))}
        </ul>
      </Panel>
    )
  }
  if (negocio && negocio !== business.slug) redirect('/expenses/new')
  const options = await getExpenseOptions(business.id)
  if (!options) notFound()

  return (
    <div className="space-y-4">
      <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-3">
        <Link href="/expenses" className="inline-flex items-center gap-1 text-[13px] text-muted hover:text-fg">
          <ChevronLeft className="size-4" aria-hidden /> Gastos
        </Link>
        <span className="text-subtle">/</span>
        <span className="flex items-center gap-2 text-[13px] font-medium text-fg">
          <span aria-hidden className="size-2.5 rounded-full" style={{ background: business.accent }} />
          {business.name}
        </span>
        {writable.length > 1 && (
          <span className="ml-auto flex gap-3 text-xs">
            {writable
              .filter((b) => b.id !== business.id)
              .map((b) => (
                <Link key={b.id} href={`/expenses/new?negocio=${b.slug}`} className="text-accent hover:underline">
                  Cambiar a {b.name}
                </Link>
              ))}
          </span>
        )}
      </div>
      <ExpenseForm key={business.id} options={options} />
    </div>
  )
}
