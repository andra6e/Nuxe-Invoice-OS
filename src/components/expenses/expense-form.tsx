'use client'

import { Plus, Receipt } from 'lucide-react'
import { useRouter } from 'next/navigation'
import * as React from 'react'
import { useIdempotencyKey } from '@/components/forms/use-action-form'
import { ReceiptInput } from '@/components/forms/receipt-input'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter } from '@/components/ui/dialog'
import { Field, FormError, Input, NativeSelect, Textarea } from '@/components/ui/field'
import { Panel, PanelHeader } from '@/components/ui/panel'
import { useToast } from '@/components/ui/toast'
import type { FieldErrors } from '@/lib/action'
import { formatMoney } from '@/lib/format'
import { toUnits } from '@/lib/payment-calc'
import { recordExpense, saveVendor, updateExpense } from '@/server/actions/expenses'
import type { CostType, ExpenseDetail, ExpenseOptions } from '@/server/types'

const decimalsOf = (options: ExpenseOptions, code: string) =>
  options.currencies.find((c) => c.code === code)?.decimals ?? 2

export function ExpenseForm({ options, expense }: { options: ExpenseOptions; expense?: ExpenseDetail }) {
  const router = useRouter()
  const toast = useToast()
  const [key] = useIdempotencyKey()
  const editing = !!expense
  // Un gasto con pagos no cambia de moneda (guard_expense).
  const currencyLocked = editing && Number(expense.paid) > 0
  const isFee = !!expense?.related_payment_id

  const firstCategory = options.categories.find((c) => !c.system_key) ?? options.categories[0]
  const [vendors, setVendors] = React.useState(options.vendors)
  const [description, setDescription] = React.useState(expense?.description ?? '')
  const [categoryId, setCategoryId] = React.useState(expense?.category_id ?? firstCategory?.id ?? '')
  const [costType, setCostType] = React.useState<CostType>(expense?.cost_type ?? firstCategory?.cost_type ?? 'general')
  const [vendorId, setVendorId] = React.useState(expense?.vendor_id ?? '')
  const [clientId, setClientId] = React.useState(expense?.client_id ?? '')
  const [currency, setCurrency] = React.useState(expense?.currency ?? options.business.base_currency)
  const [amount, setAmount] = React.useState(expense?.amount ?? '')
  const [date, setDate] = React.useState(expense?.expense_date ?? options.today)
  const [due, setDue] = React.useState(expense?.due_date ?? '')
  const [notes, setNotes] = React.useState(expense?.notes ?? '')
  const [receipt, setReceipt] = React.useState<string | null>(null)
  const [paid, setPaid] = React.useState(false)
  const [paidAmount, setPaidAmount] = React.useState('')
  const [paidDate, setPaidDate] = React.useState(options.today)
  const [methodId, setMethodId] = React.useState(options.methods[0]?.id ?? '')
  const [reference, setReference] = React.useState('')
  const [vendorDialog, setVendorDialog] = React.useState(false)
  const [pending, start] = React.useTransition()
  const [error, setError] = React.useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = React.useState<FieldErrors>({})

  // Una categoría inactiva que ya tiene el gasto sigue apareciendo al editarlo.
  const categories =
    expense && !options.categories.some((c) => c.id === expense.category_id)
      ? [
          ...options.categories,
          { id: expense.category_id, name: expense.category_name, cost_type: expense.cost_type, system_key: null },
        ]
      : options.categories
  const vendorOptions =
    expense?.vendor_id && !vendors.some((v) => v.id === expense.vendor_id)
      ? [...vendors, { id: expense.vendor_id, name: expense.vendor_name ?? 'Proveedor' }]
      : vendors

  function changeCategory(id: string) {
    setCategoryId(id)
    const c = categories.find((x) => x.id === id)
    if (c) setCostType(c.cost_type)
  }

  function submit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setFieldErrors({})
    const input = {
      description,
      category_id: categoryId,
      cost_type: costType,
      vendor_id: vendorId || null,
      client_id: clientId || null,
      currency,
      amount: amount.trim(),
      expense_date: date,
      due_date: due || null,
      notes,
      receipt_path: receipt,
    }
    start(async () => {
      const result = editing
        ? await updateExpense(expense.id, input)
        : await recordExpense(
            options.business.id,
            key,
            input,
            paid
              ? {
                  amount: (paidAmount || amount).trim(),
                  payment_date: paidDate,
                  method_id: methodId || null,
                  reference,
                  receipt_path: null,
                }
              : null,
          )
      if (!result) return
      if (!result.ok) {
        setFieldErrors(result.fieldErrors ?? {})
        return setError(result.fieldErrors ? 'Revisa los campos marcados' : result.error)
      }
      if (result.message) toast.success(result.message)
      router.push(`/expenses/${editing ? expense.id : (result.data as { id: string }).id}`)
      router.refresh()
    })
  }

  const fe = fieldErrors
  const dp = decimalsOf(options, currency)
  const validAmount = toUnits(amount, dp) !== null

  return (
    <form onSubmit={submit} noValidate className="mx-auto max-w-3xl space-y-4">
      <Panel>
        <PanelHeader
          icon={<Receipt />}
          title={editing ? 'Editar gasto' : 'Nuevo gasto'}
          description="Cuenta como gasto en su fecha (devengado). Lo que se paga se registra aparte, con su fecha de pago."
        />
        <div className="grid gap-4 border-t border-border px-5 py-4 sm:grid-cols-2">
          <FormError message={error} />
          <Field label="Descripción" htmlFor="exp-desc" error={fe.description} className="sm:col-span-2">
            <Input
              id="exp-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={200}
              autoFocus={!editing}
              aria-invalid={fe.description ? true : undefined}
            />
          </Field>
          <Field label="Categoría" htmlFor="exp-cat" error={fe.category_id}>
            <NativeSelect
              id="exp-cat"
              value={categoryId}
              onChange={(e) => changeCategory(e.target.value)}
              disabled={isFee}
            >
              {(['direct', 'general'] as const).map((t) => (
                <optgroup key={t} label={t === 'direct' ? 'Directos' : 'Generales'}>
                  {categories
                    .filter((c) => c.cost_type === t)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                </optgroup>
              ))}
            </NativeSelect>
          </Field>
          <Field
            label="Tipo de costo"
            htmlFor="exp-type"
            hint={costType === 'direct' ? 'Atribuible a un trabajo o cliente' : 'Costo de operar el negocio'}
          >
            <NativeSelect id="exp-type" value={costType} onChange={(e) => setCostType(e.target.value as CostType)}>
              <option value="direct">Directo</option>
              <option value="general">General</option>
            </NativeSelect>
          </Field>
          <Field label="Proveedor" htmlFor="exp-vendor" error={fe.vendor_id}>
            <div className="flex gap-2">
              <NativeSelect id="exp-vendor" value={vendorId} onChange={(e) => setVendorId(e.target.value)}>
                <option value="">Sin proveedor</option>
                {vendorOptions.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
              </NativeSelect>
              {options.can.write && (
                <Button
                  type="button"
                  size="icon"
                  aria-label="Nuevo proveedor"
                  title="Nuevo proveedor"
                  onClick={() => setVendorDialog(true)}
                >
                  <Plus />
                </Button>
              )}
            </div>
          </Field>
          <Field
            label="Cliente"
            htmlFor="exp-client"
            error={fe.client_id}
            hint="Opcional: si el gasto es de un trabajo"
          >
            <NativeSelect id="exp-client" value={clientId} onChange={(e) => setClientId(e.target.value)}>
              <option value="">Sin cliente</option>
              {options.clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <div className="grid grid-cols-[110px_1fr] gap-2">
            <Field label="Moneda" htmlFor="exp-currency" error={fe.currency}>
              <NativeSelect
                id="exp-currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                disabled={currencyLocked || isFee}
              >
                {options.currencies.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field
              label="Importe"
              htmlFor="exp-amount"
              error={fe.amount}
              hint={currencyLocked ? `Pagado: ${formatMoney(expense.paid, expense.currency)}` : undefined}
            >
              <Input
                id="exp-amount"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                inputMode="decimal"
                placeholder="0.00"
                className="num"
                aria-invalid={fe.amount ? true : undefined}
              />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Fecha del gasto" htmlFor="exp-date" error={fe.expense_date}>
              <Input id="exp-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="num" />
            </Field>
            <Field label="Vence" htmlFor="exp-due" error={fe.due_date}>
              <Input
                id="exp-due"
                type="date"
                value={due}
                min={date}
                onChange={(e) => setDue(e.target.value)}
                className="num"
              />
            </Field>
          </div>
          <Field label="Notas" htmlFor="exp-notes" error={fe.notes} className="sm:col-span-2">
            <Textarea
              id="exp-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={2000}
              rows={2}
            />
          </Field>
          <Field
            label={expense?.has_receipt ? 'Reemplazar comprobante' : 'Comprobante'}
            htmlFor="exp-receipt"
            error={fe.receipt_path}
            className="sm:col-span-2"
          >
            <ReceiptInput
              id="exp-receipt"
              businessId={options.business.id}
              folder="expenses"
              value={receipt}
              onChange={setReceipt}
              disabled={pending}
            />
          </Field>
        </div>
      </Panel>

      {!editing && options.can.disburse && (
        <Panel>
          <label className="flex cursor-pointer items-center gap-3 px-5 py-4 text-[13px] text-fg">
            <input
              type="checkbox"
              checked={paid}
              onChange={(e) => setPaid(e.target.checked)}
              className="size-4 accent-[var(--accent)]"
            />
            <span>
              <span className="font-medium">Ya está pagado</span>
              <span className="block text-xs text-muted">
                Registra el pago ahora; cuenta en la caja en su fecha de pago. Si pagaste en otra moneda, guárdalo y
                registra el pago desde el detalle.
              </span>
            </span>
          </label>
          {paid && (
            <div className="grid gap-4 border-t border-border px-5 py-4 sm:grid-cols-2">
              <Field
                label={`Importe pagado (${currency})`}
                htmlFor="exp-paid-amount"
                error={fe['disbursement.amount']}
                hint="Vacío = el importe completo"
              >
                <Input
                  id="exp-paid-amount"
                  value={paidAmount}
                  onChange={(e) => setPaidAmount(e.target.value)}
                  inputMode="decimal"
                  placeholder={validAmount ? amount : '0.00'}
                  className="num"
                />
              </Field>
              <Field label="Fecha del pago" htmlFor="exp-paid-date" error={fe['disbursement.payment_date']}>
                <Input
                  id="exp-paid-date"
                  type="date"
                  value={paidDate}
                  max={options.today}
                  onChange={(e) => setPaidDate(e.target.value)}
                  className="num"
                />
              </Field>
              <Field label="Método" htmlFor="exp-paid-method">
                <NativeSelect id="exp-paid-method" value={methodId} onChange={(e) => setMethodId(e.target.value)}>
                  <option value="">Sin indicar</option>
                  {options.methods.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              <Field label="Referencia" htmlFor="exp-paid-ref" error={fe['disbursement.reference']}>
                <Input
                  id="exp-paid-ref"
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  maxLength={120}
                />
              </Field>
            </div>
          )}
        </Panel>
      )}

      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={() => router.back()}>
          Cancelar
        </Button>
        <Button type="submit" variant="primary" loading={pending}>
          {editing ? 'Guardar cambios' : 'Registrar gasto'}
        </Button>
      </div>

      {vendorDialog && (
        <QuickVendorDialog
          businessId={options.business.id}
          onClose={() => setVendorDialog(false)}
          onCreated={(v) => {
            setVendors((list) => [...list, v].sort((a, b) => a.name.localeCompare(b.name, 'es')))
            setVendorId(v.id)
            setVendorDialog(false)
          }}
        />
      )}
    </form>
  )
}

function QuickVendorDialog({
  businessId,
  onClose,
  onCreated,
}: {
  businessId: string
  onClose: () => void
  onCreated: (v: { id: string; name: string }) => void
}) {
  const [name, setName] = React.useState('')
  const [taxId, setTaxId] = React.useState('')
  const [pending, start] = React.useTransition()
  const [error, setError] = React.useState<string | null>(null)
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent title="Nuevo proveedor" description="Puedes completar sus datos después en Proveedores.">
        {/* No es un <form>: está dentro del formulario del gasto. */}
        <div className="space-y-3">
          <FormError message={error} />
          <Field label="Nombre" htmlFor="qv-name">
            <Input id="qv-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={160} autoFocus />
          </Field>
          <Field label="RTN" htmlFor="qv-tax">
            <Input id="qv-tax" value={taxId} onChange={(e) => setTaxId(e.target.value)} maxLength={40} />
          </Field>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancelar
            </Button>
            <Button
              type="button"
              variant="primary"
              loading={pending}
              disabled={!name.trim()}
              onClick={() =>
                start(async () => {
                  setError(null)
                  const r = await saveVendor(businessId, null, { name, tax_id: taxId, active: true })
                  if (!r) return
                  if (!r.ok) return setError(r.fieldErrors?.name ?? r.error)
                  onCreated(r.data)
                })
              }
            >
              Crear
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  )
}
