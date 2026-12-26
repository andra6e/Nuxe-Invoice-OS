'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { HandCoins, Pencil, Plus, Tags } from 'lucide-react'
import { useRouter } from 'next/navigation'
import * as React from 'react'
import { useForm } from 'react-hook-form'
import { useActionForm } from '@/components/forms/use-action-form'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter } from '@/components/ui/dialog'
import { Field, fieldAria, FormError, Input, NativeSelect } from '@/components/ui/field'
import { Panel, PanelHeader } from '@/components/ui/panel'
import {
  expenseCategorySchema,
  paymentMethodSchema,
  type ExpenseCategoryInput,
  type PaymentMethodInput,
} from '@/lib/schemas'
import { saveExpenseCategory } from '@/server/actions/expenses'
import { savePaymentMethod } from '@/server/actions/payments'
import type { ExpenseCategoryRow, PaymentMethodKind, PaymentMethodRow } from '@/server/types'

export const METHOD_KIND_LABEL: Record<PaymentMethodKind, string> = {
  bank_transfer: 'Transferencia',
  cash: 'Efectivo',
  paypal: 'PayPal',
  binance: 'Binance',
  card: 'Tarjeta',
  other: 'Otro',
}

export function PaymentMethodsPanel({ businessId, methods }: { businessId: string; methods: PaymentMethodRow[] }) {
  const [editing, setEditing] = React.useState<PaymentMethodRow | 'new' | null>(null)
  return (
    <Panel>
      <PanelHeader
        icon={<HandCoins />}
        title="Métodos de cobro y pago"
        description="Se eligen al registrar un cobro o el pago de un gasto. Un método desactivado se conserva en lo ya registrado."
        actions={
          <Button onClick={() => setEditing('new')}>
            <Plus /> Método
          </Button>
        }
      />
      {methods.length > 0 && (
        <ul className="border-t border-border">
          {methods.map((m) => (
            <li
              key={m.id}
              className="flex items-center gap-3 border-b border-border px-5 py-3 text-[13px] last:border-0"
            >
              <span className="min-w-0 flex-1 truncate font-medium text-fg">{m.name}</span>
              {!m.active && <Badge>Inactivo</Badge>}
              <span className="text-xs text-muted">{METHOD_KIND_LABEL[m.kind]}</span>
              <Button size="icon-sm" variant="ghost" aria-label={`Editar ${m.name}`} onClick={() => setEditing(m)}>
                <Pencil />
              </Button>
            </li>
          ))}
        </ul>
      )}
      {editing && (
        <MethodDialog
          businessId={businessId}
          method={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
        />
      )}
    </Panel>
  )
}

function MethodDialog({
  businessId,
  method,
  onClose,
}: {
  businessId: string
  method: PaymentMethodRow | null
  onClose: () => void
}) {
  const router = useRouter()
  const form = useForm<PaymentMethodInput>({
    resolver: zodResolver(paymentMethodSchema) as never,
    defaultValues: method
      ? { name: method.name, kind: method.kind, active: method.active }
      : { name: '', kind: 'bank_transfer', active: true },
  })
  const { onSubmit, pending, formError } = useActionForm(
    form,
    (v) => savePaymentMethod(businessId, method?.id ?? null, v),
    {
      onSuccess: () => {
        onClose()
        router.refresh()
      },
    },
  )
  const e = form.formState.errors
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent title={method ? `Editar ${method.name}` : 'Nuevo método'}>
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <FormError message={formError} />
          <div className="grid gap-4 sm:grid-cols-[1fr_170px]">
            <Field label="Nombre" htmlFor="method-name" error={e.name?.message} hint="Por ejemplo: Banco Atlántida USD">
              <Input {...fieldAria('method-name', e.name?.message, true)} {...form.register('name')} autoFocus />
            </Field>
            <Field label="Tipo" htmlFor="method-kind">
              <NativeSelect id="method-kind" {...form.register('kind')}>
                {Object.entries(METHOD_KIND_LABEL).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </NativeSelect>
            </Field>
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-[13px] text-fg">
            <input type="checkbox" {...form.register('active')} className="size-4 accent-[var(--accent)]" />
            Activo (se puede elegir en cobros y pagos nuevos)
          </label>
          <DialogFooter>
            <Button type="submit" variant="primary" loading={pending}>
              Guardar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function ExpenseCategoriesPanel({
  businessId,
  categories,
}: {
  businessId: string
  categories: ExpenseCategoryRow[]
}) {
  const [editing, setEditing] = React.useState<ExpenseCategoryRow | 'new' | null>(null)
  return (
    <Panel>
      <PanelHeader
        icon={<Tags />}
        title="Categorías de gasto"
        description="Directo: se puede atribuir a un trabajo o cliente. General: costo de operar el negocio."
        actions={
          <Button onClick={() => setEditing('new')}>
            <Plus /> Categoría
          </Button>
        }
      />
      {categories.length > 0 && (
        <ul className="border-t border-border">
          {categories.map((c) => (
            <li
              key={c.id}
              className="flex items-center gap-3 border-b border-border px-5 py-3 text-[13px] last:border-0"
            >
              <span className="min-w-0 flex-1 truncate font-medium text-fg">{c.name}</span>
              {c.system_key && <Badge tone="accent">Sistema</Badge>}
              {!c.active && <Badge>Inactiva</Badge>}
              <span className="text-xs text-muted">{c.cost_type === 'direct' ? 'Directo' : 'General'}</span>
              <Button size="icon-sm" variant="ghost" aria-label={`Editar ${c.name}`} onClick={() => setEditing(c)}>
                <Pencil />
              </Button>
            </li>
          ))}
        </ul>
      )}
      {editing && (
        <CategoryDialog
          businessId={businessId}
          category={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
        />
      )}
    </Panel>
  )
}

function CategoryDialog({
  businessId,
  category,
  onClose,
}: {
  businessId: string
  category: ExpenseCategoryRow | null
  onClose: () => void
}) {
  const router = useRouter()
  const form = useForm<ExpenseCategoryInput>({
    resolver: zodResolver(expenseCategorySchema) as never,
    defaultValues: category
      ? { name: category.name, cost_type: category.cost_type, active: category.active }
      : { name: '', cost_type: 'general', active: true },
  })
  const { onSubmit, pending, formError } = useActionForm(
    form,
    (v) => saveExpenseCategory(businessId, category?.id ?? null, v),
    {
      onSuccess: () => {
        onClose()
        router.refresh()
      },
    },
  )
  const e = form.formState.errors
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        title={category ? `Editar ${category.name}` : 'Nueva categoría'}
        description="Los gastos ya registrados conservan su tipo de costo."
      >
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <FormError message={formError} />
          <div className="grid gap-4 sm:grid-cols-[1fr_150px]">
            <Field label="Nombre" htmlFor="cat-name" error={e.name?.message}>
              <Input {...fieldAria('cat-name', e.name?.message)} {...form.register('name')} autoFocus />
            </Field>
            <Field label="Tipo de costo" htmlFor="cat-type">
              <NativeSelect id="cat-type" {...form.register('cost_type')}>
                <option value="direct">Directo</option>
                <option value="general">General</option>
              </NativeSelect>
            </Field>
          </div>
          {category?.system_key ? (
            <p className="text-xs text-subtle">La usan las comisiones de cobro: no se puede desactivar.</p>
          ) : (
            <label className="flex cursor-pointer items-center gap-2 text-[13px] text-fg">
              <input type="checkbox" {...form.register('active')} className="size-4 accent-[var(--accent)]" />
              Activa (se puede elegir en gastos nuevos)
            </label>
          )}
          <DialogFooter>
            <Button type="submit" variant="primary" loading={pending}>
              Guardar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
