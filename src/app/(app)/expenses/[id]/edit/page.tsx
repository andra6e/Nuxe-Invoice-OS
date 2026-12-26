import { ChevronLeft } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { z } from 'zod'
import { ExpenseForm } from '@/components/expenses/expense-form'
import { getExpense, getExpenseOptions } from '@/server/queries'
import { requireAppContext } from '@/server/session'

export const metadata: Metadata = { title: 'Editar gasto' }

export default async function EditExpensePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!z.uuid().safeParse(id).success) notFound()
  const [{ org }, expense] = await Promise.all([requireAppContext(), getExpense(id)])
  if (!expense || expense.organization_id !== org.id || !expense.can.edit) notFound()
  const options = await getExpenseOptions(expense.business_id)
  if (!options) notFound()

  return (
    <div className="space-y-4">
      <div className="mx-auto max-w-3xl">
        <Link
          href={`/expenses/${expense.id}`}
          className="inline-flex items-center gap-1 text-[13px] text-muted hover:text-fg"
        >
          <ChevronLeft className="size-4" aria-hidden /> {expense.description}
        </Link>
      </div>
      <ExpenseForm options={options} expense={expense} />
    </div>
  )
}
