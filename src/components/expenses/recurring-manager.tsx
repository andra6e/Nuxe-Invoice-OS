'use client'

import { Pause, Pencil, Play, Plus, Repeat } from 'lucide-react'
import { useRouter } from 'next/navigation'
import * as React from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter } from '@/components/ui/dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { Field, FormError, Input, NativeSelect, Textarea } from '@/components/ui/field'
import { Panel, PanelHeader } from '@/components/ui/panel'
import { useToast } from '@/components/ui/toast'
import type { FieldErrors } from '@/lib/action'
import { formatDate, formatMoney } from '@/lib/format'
import { saveRecurringExpense } from '@/server/actions/expenses'
import type { CostType, ExpenseOptions, RecurrenceFrequency, RecurringExpense } from '@/server/types'
import { GenerateRecurringButton } from './generate-button'

export const FREQUENCY_LABEL: Record<RecurrenceFrequency, string> = {
  weekly: 'Semanal',
  monthly: 'Mensual',
  quarterly: 'Trimestral',
  yearly: 'Anual',
}

type BusinessOption = { id: string; name: string; accent: string }

export function RecurringManager({
  organizationId,
  scopeId,
  items,
  businesses,
  options,
}: {
  organizationId: string
  scopeId: string | null
  items: RecurringExpense[]
  businesses: BusinessOption[]
  /** Opciones de los negocios donde se puede escribir. */
  options: ExpenseOptions[]
}) {
  const [editing, setEditing] = React.useState<RecurringExpense | 'new' | null>(null)
  const byId = new Map(businesses.map((b) => [b.id, b]))
  const canWrite = options.length > 0
  const due = items.filter((i) => i.due).length

  return (
    <Panel>
      <PanelHeader
        icon={<Repeat />}
        title="Gastos recurrentes"
        description="Suscripciones y pagos fijos. «Generar» crea los gastos vencidos hasta hoy para que los revises: nunca registra pagos."
        actions={
          canWrite && (
            <div className="flex flex-wrap items-start gap-2">
              <GenerateRecurringButton organizationId={organizationId} businessId={scopeId} size="md" />
              <Button variant="primary" onClick={() => setEditing('new')}>
                <Plus /> Recurrencia
              </Button>
            </div>
          )
        }
      />
      {due > 0 && (
        <p className="border-t border-border bg-violet-soft px-5 py-2.5 text-xs text-violet">
          {due === 1 ? 'Una recurrencia tiene' : `${due} recurrencias tienen`} gastos por generar.
        </p>
      )}
      {items.length === 0 ? (
        <EmptyState
          icon={<Repeat />}
          title="Sin recurrencias"
          description="Agrega las suscripciones y pagos fijos para no tener que escribirlos cada mes."
          className="border-t border-border"
        />
      ) : (
        <ul className="border-t border-border">
          {items.map((r) => {
            const b = byId.get(r.business_id)
            return (
              <li
                key={r.id}
                className="flex flex-wrap items-center gap-3 border-b border-border px-5 py-3 text-[13px] last:border-0"
              >
                <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ background: b?.accent }} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-fg">
                    {r.description}
                    <span className="sr-only"> · {b?.name}</span>
                  </p>
                  <p className="truncate text-xs text-muted">
                    {FREQUENCY_LABEL[r.frequency]} · {r.category_name}
                    {r.vendor_name ? ` · ${r.vendor_name}` : ''} ·{' '}
                    <span className="num">
                      {r.finished ? `Terminó el ${formatDate(r.end_date)}` : `Próximo: ${formatDate(r.next_run_date)}`}
                    </span>
                  </p>
                </div>
                {r.status === 'paused' && <Badge>En pausa</Badge>}
                {r.due && <Badge tone="violet">Por generar</Badge>}
                {r.finished && <Badge tone="muted">Terminada</Badge>}
                <span className="num text-fg">{formatMoney(r.amount, r.currency)}</span>
                {r.can_edit && options.some((o) => o.business.id === r.business_id) && (
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    aria-label={`Editar ${r.description}`}
                    onClick={() => setEditing(r)}
                  >
                    <Pencil />
                  </Button>
                )}
              </li>
            )
          })}
        </ul>
      )}
      {editing && (
        <RecurringDialog
          recurrence={editing === 'new' ? null : editing}
          options={options}
          onClose={() => setEditing(null)}
        />
      )}
    </Panel>
  )
}

function RecurringDialog({
  recurrence,
  options,
  onClose,
}: {
  recurrence: RecurringExpense | null
  options: ExpenseOptions[]
  onClose: () => void
}) {
  const router = useRouter()
  const toast = useToast()
  const [businessId, setBusinessId] = React.useState(recurrence?.business_id ?? options[0]!.business.id)
  const opts = options.find((o) => o.business.id === businessId) ?? options[0]!
  const firstCategory = opts.categories.find((c) => !c.system_key) ?? opts.categories[0]
  const [description, setDescription] = React.useState(recurrence?.description ?? '')
  const [categoryId, setCategoryId] = React.useState(recurrence?.category_id ?? firstCategory?.id ?? '')
  const [costType, setCostType] = React.useState<CostType>(
    recurrence?.cost_type ?? firstCategory?.cost_type ?? 'general',
  )
  const [vendorId, setVendorId] = React.useState(recurrence?.vendor_id ?? '')
  const [clientId, setClientId] = React.useState(recurrence?.client_id ?? '')
  const [currency, setCurrency] = React.useState(recurrence?.currency ?? opts.business.base_currency)
  const [amount, setAmount] = React.useState(recurrence?.amount ?? '')
  const [frequency, setFrequency] = React.useState<RecurrenceFrequency>(recurrence?.frequency ?? 'monthly')
  const [next, setNext] = React.useState(recurrence?.next_run_date ?? opts.today)
  const [end, setEnd] = React.useState(recurrence?.end_date ?? '')
  const [status, setStatus] = React.useState<'active' | 'paused'>(recurrence?.status ?? 'active')
  const [notes, setNotes] = React.useState(recurrence?.notes ?? '')
  const [pending, start] = React.useTransition()
  const [error, setError] = React.useState<string | null>(null)
  const [fe, setFe] = React.useState<FieldErrors>({})

  function changeBusiness(id: string) {
    setBusinessId(id)
    const o = options.find((x) => x.business.id === id)!
    const c = o.categories.find((x) => !x.system_key) ?? o.categories[0]
    setCategoryId(c?.id ?? '')
    setCostType(c?.cost_type ?? 'general')
    setVendorId('')
    setClientId('')
    setCurrency(o.business.base_currency)
  }

  function submit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setFe({})
    start(async () => {
      const r = await saveRecurringExpense(businessId, recurrence?.id ?? null, {
        description,
        category_id: categoryId,
        cost_type: costType,
        vendor_id: vendorId || null,
        client_id: clientId || null,
        currency,
        amount: amount.trim(),
        frequency,
        next_run_date: next,
        end_date: end || null,
        status,
        notes,
      })
      if (!r) return
      if (!r.ok) {
        setFe(r.fieldErrors ?? {})
        return setError(r.fieldErrors ? 'Revisa los campos marcados' : r.error)
      }
      if (r.message) toast.success(r.message)
      router.refresh()
      onClose()
    })
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        title={recurrence ? 'Editar recurrencia' : 'Nueva recurrencia'}
        description="Los gastos ya generados no cambian."
        className="sm:max-w-xl"
      >
        <form onSubmit={submit} noValidate className="space-y-4">
          <FormError message={error} />
          {!recurrence && options.length > 1 && (
            <Field label="Negocio" htmlFor="rec-business">
              <NativeSelect id="rec-business" value={businessId} onChange={(e) => changeBusiness(e.target.value)}>
                {options.map((o) => (
                  <option key={o.business.id} value={o.business.id}>
                    {o.business.name}
                  </option>
                ))}
              </NativeSelect>
            </Field>
          )}
          <Field label="Descripción" htmlFor="rec-desc" error={fe.description}>
            <Input
              id="rec-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={200}
              autoFocus
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Categoría" htmlFor="rec-cat" error={fe.category_id}>
              <NativeSelect
                id="rec-cat"
                value={categoryId}
                onChange={(e) => {
                  setCategoryId(e.target.value)
                  const c = opts.categories.find((x) => x.id === e.target.value)
                  if (c) setCostType(c.cost_type)
                }}
              >
                {opts.categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label="Tipo de costo" htmlFor="rec-type">
              <NativeSelect id="rec-type" value={costType} onChange={(e) => setCostType(e.target.value as CostType)}>
                <option value="direct">Directo</option>
                <option value="general">General</option>
              </NativeSelect>
            </Field>
            <Field label="Proveedor" htmlFor="rec-vendor">
              <NativeSelect id="rec-vendor" value={vendorId} onChange={(e) => setVendorId(e.target.value)}>
                <option value="">Sin proveedor</option>
                {opts.vendors.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label="Cliente" htmlFor="rec-client">
              <NativeSelect id="rec-client" value={clientId} onChange={(e) => setClientId(e.target.value)}>
                <option value="">Sin cliente</option>
                {opts.clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <div className="grid grid-cols-[100px_1fr] gap-2">
              <Field label="Moneda" htmlFor="rec-currency">
                <NativeSelect id="rec-currency" value={currency} onChange={(e) => setCurrency(e.target.value)}>
                  {opts.currencies.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              <Field label="Importe" htmlFor="rec-amount" error={fe.amount}>
                <Input
                  id="rec-amount"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  inputMode="decimal"
                  placeholder="0.00"
                  className="num"
                />
              </Field>
            </div>
            <Field label="Frecuencia" htmlFor="rec-freq">
              <NativeSelect
                id="rec-freq"
                value={frequency}
                onChange={(e) => setFrequency(e.target.value as RecurrenceFrequency)}
              >
                {Object.entries(FREQUENCY_LABEL).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label="Próximo gasto" htmlFor="rec-next" error={fe.next_run_date}>
              <Input id="rec-next" type="date" value={next} onChange={(e) => setNext(e.target.value)} className="num" />
            </Field>
            <Field label="Termina" htmlFor="rec-end" error={fe.end_date} hint="Vacío = sin fecha final">
              <Input
                id="rec-end"
                type="date"
                value={end}
                min={next}
                onChange={(e) => setEnd(e.target.value)}
                className="num"
              />
            </Field>
          </div>
          <Field label="Notas" htmlFor="rec-notes" error={fe.notes}>
            <Textarea
              id="rec-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={2000}
              rows={2}
            />
          </Field>
          <DialogFooter>
            {recurrence && (
              <Button
                type="button"
                variant="ghost"
                className="sm:mr-auto"
                onClick={() => setStatus(status === 'active' ? 'paused' : 'active')}
              >
                {status === 'active' ? <Pause /> : <Play />}
                {status === 'active' ? 'Pausar al guardar' : 'Reanudar al guardar'}
              </Button>
            )}
            <Button type="submit" variant="primary" loading={pending}>
              Guardar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
