import { ChevronLeft, Paperclip, Repeat, TriangleAlert, Wallet } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { z } from 'zod'
import { ExpenseActions, VoidDisbursementButton } from '@/components/expenses/expense-actions'
import { COST_TYPE_LABEL, ExpenseStateBadge } from '@/components/expenses/expense-status'
import { Badge } from '@/components/ui/badge'
import { EmptyState } from '@/components/ui/empty-state'
import { Panel, PanelHeader } from '@/components/ui/panel'
import { formatDate, formatDateTime, formatMoney, formatRate } from '@/lib/format'
import { getExpense, getExpenseOptions } from '@/server/queries'
import { requireAppContext } from '@/server/session'

export const metadata: Metadata = { title: 'Gasto' }

export default async function ExpensePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!z.uuid().safeParse(id).success) notFound()
  const [{ org, businesses }, expense] = await Promise.all([requireAppContext(), getExpense(id)])
  if (!expense || expense.organization_id !== org.id) notFound()
  const business = businesses.find((b) => b.id === expense.business_id)
  if (!business) notFound()
  const options = expense.can.disburse ? await getExpenseOptions(business.id) : null

  const money = (v: string) => formatMoney(v, expense.currency)
  const rows: [string, React.ReactNode][] = [
    ['Importe', money(expense.amount)],
    ['Pagado', money(expense.paid)],
    ['Pendiente', money(expense.pending)],
    ['Fecha del gasto', formatDate(expense.expense_date)],
    ['Vence', formatDate(expense.due_date)],
    ['Categoría', expense.category_name],
    ['Tipo de costo', COST_TYPE_LABEL[expense.cost_type]],
    ['Proveedor', expense.vendor_name ?? 'Sin proveedor'],
    ['Cliente', expense.client_name ?? '—'],
    ['Registrado', formatDateTime(expense.created_at, org.timezone)],
    ...(expense.reviewed_at
      ? ([['Confirmado', formatDateTime(expense.reviewed_at, org.timezone)]] as [string, string][])
      : []),
    ...(expense.voided_at
      ? ([['Anulado', formatDateTime(expense.voided_at, org.timezone)]] as [string, string][])
      : []),
  ]

  return (
    <div className="space-y-4">
      <Link href="/expenses" className="inline-flex items-center gap-1 text-[13px] text-muted hover:text-fg">
        <ChevronLeft className="size-4" aria-hidden /> Gastos
      </Link>

      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1 basis-64">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-semibold tracking-tight text-fg">{expense.description}</h1>
            <ExpenseStateBadge state={expense.state} />
            {expense.recurrence_id && (
              <Badge tone="violet">
                <Repeat className="size-3" aria-hidden /> Recurrente
              </Badge>
            )}
          </div>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-[13px] text-muted">
            <span aria-hidden className="size-2 rounded-full" style={{ background: business.accent }} />
            {business.name} · <span className="num font-medium text-fg">{money(expense.amount)}</span> ·{' '}
            <span className="num">{formatDate(expense.expense_date)}</span>
            {expense.related_payment_id && (
              <>
                ·
                <Link href={`/payments/${expense.related_payment_id}`} className="hover:text-fg hover:underline">
                  Comisión de un cobro
                </Link>
              </>
            )}
          </p>
        </div>
        <ExpenseActions expense={expense} options={options} />
      </div>

      {expense.status === 'void' && (
        <p className="flex items-start gap-2 rounded-[12px] border border-danger/30 bg-danger-soft px-4 py-3 text-[13px] text-danger">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>Gasto anulado. Motivo: {expense.void_reason}</span>
        </p>
      )}
      {expense.status === 'pending_review' && (
        <p className="flex items-start gap-2 rounded-[12px] border border-violet/30 bg-violet-soft px-4 py-3 text-[13px] text-violet">
          <Repeat className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>Generado por una recurrencia. No cuenta en los totales hasta que lo revises y lo confirmes.</span>
        </p>
      )}
      {expense.status === 'active' && Number(expense.paid) > 0 && expense.can.edit && !expense.can.void && (
        <p className="text-xs text-subtle">
          Para anular este gasto, primero anula sus pagos. El importe no puede bajar de lo ya pagado.
        </p>
      )}

      <div className="grid items-start grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <Panel>
          <PanelHeader
            icon={<Wallet />}
            title="Pagos"
            description="Lo que ya se pagó de este gasto, por fecha de pago (flujo de caja)."
          />
          {expense.disbursements.length === 0 ? (
            <EmptyState
              icon={<Wallet />}
              title="Sin pagos"
              description={expense.status === 'active' ? 'Todavía no se ha pagado nada.' : 'Este gasto no tiene pagos.'}
              className="border-t border-border"
            />
          ) : (
            <ul className="border-t border-border">
              {expense.disbursements.map((d) => (
                <li
                  key={d.id}
                  className="flex flex-wrap items-center gap-3 border-b border-border px-5 py-3 text-[13px] last:border-0"
                >
                  <div className="min-w-0 flex-1">
                    <p className="num text-fg">{formatDate(d.payment_date)}</p>
                    <p className="truncate text-xs text-muted">
                      {[d.method_name, d.reference].filter(Boolean).join(' · ') || 'Sin método'}
                      {d.status === 'void' && d.void_reason ? ` · Anulado: ${d.void_reason}` : ''}
                    </p>
                    {d.rate && (
                      <p className="num text-xs text-subtle">
                        Salda {money(d.amount_applied)} · 1 {d.rate.base} = {formatRate(d.rate.rate)} {d.rate.quote} (
                        {formatDate(d.rate.effective_date)})
                      </p>
                    )}
                  </div>
                  {d.has_receipt && (
                    <a
                      href={`/receipts/disbursement/${d.id}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-muted hover:text-fg"
                      aria-label="Ver comprobante del pago"
                    >
                      <Paperclip className="size-4" />
                    </a>
                  )}
                  {d.status === 'void' && <Badge tone="muted">Anulado</Badge>}
                  <span className={`num ${d.status === 'void' ? 'text-subtle line-through' : 'text-fg'}`}>
                    {formatMoney(d.amount, d.currency)}
                  </span>
                  {d.status === 'confirmed' && expense.can.void_disbursement && (
                    <VoidDisbursementButton disbursement={d} currency={d.currency} />
                  )}
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <div className="space-y-4">
          <Panel>
            <PanelHeader title="Resumen" />
            <dl className="space-y-2.5 border-t border-border px-5 py-4 text-[13px]">
              {rows.map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4">
                  <dt className="text-muted">{label}</dt>
                  <dd className="num text-right text-fg">{value}</dd>
                </div>
              ))}
            </dl>
          </Panel>
          {expense.notes && (
            <Panel>
              <PanelHeader title="Notas" />
              <p className="border-t border-border px-5 py-4 text-[13px] whitespace-pre-wrap text-fg">
                {expense.notes}
              </p>
            </Panel>
          )}
        </div>
      </div>
    </div>
  )
}
