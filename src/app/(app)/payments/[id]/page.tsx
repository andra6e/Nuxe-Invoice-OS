import { ChevronLeft, Link2, Receipt, TriangleAlert } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { z } from 'zod'
import { ExpenseStateBadge } from '@/components/expenses/expense-status'
import { PaymentActions, ReverseAllocationButton } from '@/components/payments/payment-actions'
import { AllocationStatusBadge, PaymentStatusBadge } from '@/components/payments/payment-status'
import { EmptyState } from '@/components/ui/empty-state'
import { Panel, PanelHeader } from '@/components/ui/panel'
import { formatDate, formatDateTime, formatMoney, formatRate } from '@/lib/format'
import { getPayment, getPaymentOptions, listOpenInvoices } from '@/server/queries'
import { requireAppContext } from '@/server/session'

export const metadata: Metadata = { title: 'Pago' }

type SearchParams = Promise<{ asignar?: string }>

export default async function PaymentPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: SearchParams
}) {
  const { id } = await params
  if (!z.uuid().safeParse(id).success) notFound()
  const [{ org, businesses }, payment, { asignar }] = await Promise.all([
    requireAppContext(),
    getPayment(id),
    searchParams,
  ])
  if (!payment || payment.organization_id !== org.id) notFound()
  const business = businesses.find((b) => b.id === payment.business_id)
  if (!business) notFound()

  const [options, invoices] = payment.can.allocate
    ? await Promise.all([getPaymentOptions(business.id), listOpenInvoices(business.id, payment.client_id)])
    : [null, []]

  const money = (v: string) => formatMoney(v, payment.currency)
  const rows: [string, React.ReactNode][] = [
    ['Importe', money(payment.amount)],
    ['Aplicado', money(payment.allocated)],
    ['Sin asignar', money(payment.unallocated)],
    ['Fecha del cobro', formatDate(payment.payment_date, 'Sin fecha en el origen')],
    ['Método', payment.method_name ?? 'Sin indicar'],
    ['Referencia', payment.reference ?? '—'],
    ['Registrado', formatDateTime(payment.created_at, org.timezone)],
    ...(payment.voided_at
      ? ([['Anulado', formatDateTime(payment.voided_at, org.timezone)]] as [string, string][])
      : []),
  ]

  return (
    <div className="space-y-4">
      <Link href="/payments" className="inline-flex items-center gap-1 text-[13px] text-muted hover:text-fg">
        <ChevronLeft className="size-4" aria-hidden /> Pagos
      </Link>

      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1 basis-64">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="num text-xl font-semibold tracking-tight text-fg">{money(payment.amount)}</h1>
            <PaymentStatusBadge status={payment.status} unallocated={payment.unallocated} />
          </div>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-[13px] text-muted">
            <span aria-hidden className="size-2 rounded-full" style={{ background: business.accent }} />
            {business.name} ·
            <Link href={`/clients/${payment.client_id}`} className="hover:text-fg hover:underline">
              {payment.client_name}
            </Link>
            · <span className="num">{formatDate(payment.payment_date, 'Sin fecha')}</span>
          </p>
        </div>
        <PaymentActions payment={payment} options={options} invoices={invoices} openAllocate={asignar === '1'} />
      </div>

      {payment.status === 'void' && (
        <p className="flex items-start gap-2 rounded-[12px] border border-danger/30 bg-danger-soft px-4 py-3 text-[13px] text-danger">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>Cobro anulado. Motivo: {payment.void_reason}</span>
        </p>
      )}
      {payment.status === 'confirmed' && Number(payment.unallocated) > 0 && (
        <p className="flex items-start gap-2 rounded-[12px] border border-expense/30 bg-expense-soft px-4 py-3 text-[13px] text-expense">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>
            {money(payment.unallocated)} sin asignar: es saldo a favor de {payment.client_name} hasta que lo apliques a
            una factura.
          </span>
        </p>
      )}

      <div className="grid items-start grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-4">
          <Panel>
            <PanelHeader
              icon={<Link2 />}
              title="Asignaciones"
              description="A qué facturas se aplicó este cobro. Una reversión no borra la asignación: queda en el historial."
            />
            {payment.allocations.length === 0 ? (
              <EmptyState
                icon={<Link2 />}
                title="Sin asignaciones"
                description="Este cobro todavía no se aplicó a ninguna factura."
                className="border-t border-border"
              />
            ) : (
              <div className="overflow-x-auto border-t border-border">
                <table className="w-full text-left text-[13px]">
                  <caption className="sr-only">Asignaciones del cobro</caption>
                  <thead className="text-xs text-subtle">
                    <tr className="border-b border-border">
                      <th scope="col" className="px-5 py-2.5 font-medium">
                        Factura
                      </th>
                      <th scope="col" className="px-3 py-2.5 text-right font-medium">
                        Del cobro
                      </th>
                      <th scope="col" className="hidden px-3 py-2.5 text-right font-medium sm:table-cell">
                        Aplicado
                      </th>
                      <th scope="col" className="hidden px-3 py-2.5 font-medium md:table-cell">
                        Estado
                      </th>
                      <th scope="col" className="px-5 py-2.5">
                        <span className="sr-only">Acciones</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {payment.allocations.map((a) => (
                      <tr key={a.id} className="border-b border-border align-top last:border-0">
                        <td className="px-5 py-3">
                          <Link
                            href={`/invoices/${a.invoice_id}`}
                            className="num font-medium text-fg hover:underline hover:underline-offset-2"
                          >
                            {a.invoice_number}
                          </Link>
                          {a.rate && (
                            <span className="num mt-0.5 block text-xs text-muted">
                              1 {a.rate.base} = {formatRate(a.rate.rate)} {a.rate.quote} ·{' '}
                              {formatDate(a.rate.effective_date)}
                            </span>
                          )}
                          {a.status === 'reversed' && a.reverse_reason && (
                            <span className="mt-0.5 block text-xs text-subtle">Revertida: {a.reverse_reason}</span>
                          )}
                          <span className="mt-1 inline-block md:hidden">
                            <AllocationStatusBadge status={a.status} />
                          </span>
                        </td>
                        <td
                          className={`num px-3 py-3 text-right whitespace-nowrap ${a.status === 'reversed' ? 'text-subtle line-through' : 'text-fg'}`}
                        >
                          {money(a.amount_from_payment)}
                        </td>
                        <td className="num hidden px-3 py-3 text-right whitespace-nowrap text-muted sm:table-cell">
                          {formatMoney(a.amount_applied, a.invoice_currency)}
                        </td>
                        <td className="hidden px-3 py-3 md:table-cell">
                          <AllocationStatusBadge status={a.status} />
                        </td>
                        <td className="px-5 py-2 text-right">
                          {payment.can.reverse && a.status === 'active' && (
                            <ReverseAllocationButton
                              allocation={a}
                              label={`${money(a.amount_from_payment)} aplicados a ${a.invoice_number}`}
                            />
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>

          {payment.fees.length > 0 && (
            <Panel>
              <PanelHeader
                icon={<Receipt />}
                title="Comisiones"
                description="Registradas como gasto de este negocio."
              />
              <ul className="border-t border-border">
                {payment.fees.map((fee) => (
                  <li key={fee.id} className="border-b border-border last:border-0">
                    <Link
                      href={`/expenses/${fee.id}`}
                      className="flex items-center gap-3 px-5 py-3 text-[13px] hover:bg-surface-2/50"
                    >
                      <span className="min-w-0 flex-1 truncate text-fg">{fee.description}</span>
                      <ExpenseStateBadge state={fee.state} />
                      <span className="num text-fg">{money(fee.amount)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </div>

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
          {payment.notes && (
            <Panel>
              <PanelHeader title="Notas" />
              <p className="border-t border-border px-5 py-4 text-[13px] whitespace-pre-wrap text-fg">
                {payment.notes}
              </p>
            </Panel>
          )}
        </div>
      </div>
    </div>
  )
}
