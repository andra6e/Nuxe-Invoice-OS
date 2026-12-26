'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { Hash, Pencil, Percent, Plus } from 'lucide-react'
import { useRouter } from 'next/navigation'
import * as React from 'react'
import { useForm } from 'react-hook-form'
import { useActionForm } from '@/components/forms/use-action-form'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter } from '@/components/ui/dialog'
import { Field, fieldAria, FormError, Input } from '@/components/ui/field'
import { Panel, PanelHeader } from '@/components/ui/panel'
import { useToast } from '@/components/ui/toast'
import { taxRateSchema, type TaxRateInput } from '@/lib/schemas'
import { saveTaxRate, setInvoiceSequence } from '@/server/actions/invoices'
import type { TaxRate } from '@/server/types'

const formatNumber = (prefix: string, n: number) => `${prefix}-${String(n).padStart(3, '0')}`

export function TaxRatesPanel({ businessId, taxRates }: { businessId: string; taxRates: TaxRate[] }) {
  const [editing, setEditing] = React.useState<TaxRate | 'new' | null>(null)
  return (
    <Panel>
      <PanelHeader
        icon={<Percent />}
        title="Impuestos"
        description="Se eligen en cada factura. Sin ninguno, la factura sale sin impuesto."
        actions={
          <Button onClick={() => setEditing('new')}>
            <Plus /> Impuesto
          </Button>
        }
      />
      <p className="border-t border-border px-5 py-3 text-xs text-muted">
        El sistema no sabe qué impuestos te corresponden: confírmalos con tu contador antes de usarlos en facturas
        oficiales.
      </p>
      {taxRates.length > 0 && (
        <ul className="border-t border-border">
          {taxRates.map((t) => (
            <li
              key={t.id}
              className="flex items-center gap-3 border-b border-border px-5 py-3 text-[13px] last:border-0"
            >
              <span className="min-w-0 flex-1 truncate font-medium text-fg">{t.name}</span>
              {!t.active && <Badge>Inactivo</Badge>}
              <span className="num text-muted">{t.rate} %</span>
              <Button size="icon-sm" variant="ghost" aria-label={`Editar ${t.name}`} onClick={() => setEditing(t)}>
                <Pencil />
              </Button>
            </li>
          ))}
        </ul>
      )}
      {editing && (
        <TaxRateDialog
          businessId={businessId}
          taxRate={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
        />
      )}
    </Panel>
  )
}

function TaxRateDialog({
  businessId,
  taxRate,
  onClose,
}: {
  businessId: string
  taxRate: TaxRate | null
  onClose: () => void
}) {
  const router = useRouter()
  const form = useForm<TaxRateInput>({
    resolver: zodResolver(taxRateSchema) as never,
    defaultValues: taxRate
      ? { name: taxRate.name, rate: taxRate.rate, active: taxRate.active }
      : { name: '', rate: '', active: true },
  })
  const { onSubmit, pending, formError } = useActionForm(form, (v) => saveTaxRate(businessId, taxRate?.id ?? null, v), {
    onSuccess: () => {
      onClose()
      router.refresh()
    },
  })
  const e = form.formState.errors

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        title={taxRate ? `Editar ${taxRate.name}` : 'Nuevo impuesto'}
        description="Las facturas ya emitidas conservan el porcentaje que tenían."
      >
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <FormError message={formError} />
          <div className="grid gap-4 sm:grid-cols-[1fr_140px]">
            <Field label="Nombre" htmlFor="tax-name" error={e.name?.message}>
              <Input {...fieldAria('tax-name', e.name?.message)} {...form.register('name')} autoFocus />
            </Field>
            <Field label="Porcentaje" htmlFor="tax-rate" error={e.rate?.message}>
              <Input
                {...fieldAria('tax-rate', e.rate?.message)}
                {...form.register('rate')}
                inputMode="decimal"
                className="num"
              />
            </Field>
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-[13px] text-fg">
            <input type="checkbox" {...form.register('active')} className="size-4 accent-[var(--accent)]" />
            Activo (se puede elegir en facturas nuevas)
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

export function NumberingPanel({
  businessId,
  prefix,
  nextNumber,
}: {
  businessId: string
  prefix: string
  nextNumber: number
}) {
  const [open, setOpen] = React.useState(false)
  return (
    <Panel>
      <PanelHeader
        icon={<Hash />}
        title="Numeración"
        description="El número se asigna al emitir y no se reutiliza."
        actions={<Button onClick={() => setOpen(true)}>Cambiar</Button>}
      />
      <p className="border-t border-border px-5 py-4 text-[13px] text-muted">
        Próxima factura: <strong className="num text-fg">{formatNumber(prefix, nextNumber)}</strong>
      </p>
      {open && <NumberingDialog businessId={businessId} nextNumber={nextNumber} onClose={() => setOpen(false)} />}
    </Panel>
  )
}

function NumberingDialog({
  businessId,
  nextNumber,
  onClose,
}: {
  businessId: string
  nextNumber: number
  onClose: () => void
}) {
  const router = useRouter()
  const toast = useToast()
  const [value, setValue] = React.useState(String(nextNumber))
  const [reason, setReason] = React.useState('')
  const [error, setError] = React.useState<string | null>(null)
  const [pending, start] = React.useTransition()

  function submit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    start(async () => {
      const result = await setInvoiceSequence(businessId, value.trim(), reason.trim())
      if (!result) return
      if (!result.ok) return setError(result.error)
      toast.success(result.message ?? 'Numeración actualizada')
      router.refresh()
      onClose()
    })
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        title="Cambiar la numeración"
        description="Sirve para continuar la numeración que ya usabas. Queda registrado en la auditoría."
      >
        <form onSubmit={submit} className="space-y-4">
          <FormError message={error} />
          <Field label="Próximo número" htmlFor="seq-next" hint="Solo el número, sin prefijo">
            <Input
              id="seq-next"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              inputMode="numeric"
              className="num"
              autoFocus
            />
          </Field>
          <Field label="Motivo" htmlFor="seq-reason">
            <Input id="seq-reason" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} />
          </Field>
          <DialogFooter>
            <Button type="submit" variant="primary" loading={pending} disabled={reason.trim().length < 3}>
              Guardar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
