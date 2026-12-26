'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { ScrollText } from 'lucide-react'
import * as React from 'react'
import { useForm } from 'react-hook-form'
import { useActionForm } from '@/components/forms/use-action-form'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogTrigger } from '@/components/ui/dialog'
import { Field, fieldAria, FormError, Input, Textarea } from '@/components/ui/field'
import { Panel, PanelHeader } from '@/components/ui/panel'
import { clientBillingSchema, type ClientBillingInput } from '@/lib/schemas'
import { saveClientBilling } from '@/server/actions/clients'
import type { ClientBilling } from '@/server/types'

/** Condiciones de pago y contrato que el editor de facturas propone para este cliente, por negocio. */
export function ClientBillingPanel({ clientId, rows }: { clientId: string; rows: ClientBilling[] }) {
  return (
    <Panel>
      <PanelHeader
        icon={<ScrollText />}
        title="Condiciones de facturación"
        description="Se proponen al crear una factura. Las ya emitidas no cambian."
      />
      <ul className="border-t border-border">
        {rows.map((row) => (
          <li key={row.business_id} className="border-b border-border px-5 py-3 text-[13px] last:border-0">
            <div className="flex items-center gap-2">
              <span aria-hidden className="size-2 rounded-full" style={{ background: row.accent }} />
              <span className="min-w-0 flex-1 truncate font-medium text-fg">{row.business_name}</span>
              {row.can_edit && <BillingDialog clientId={clientId} row={row} />}
            </div>
            <p className="mt-1 line-clamp-3 whitespace-pre-line text-muted">
              {row.payment_terms ??
                (row.default_terms ? `Las del negocio: ${row.default_terms}` : 'Sin condiciones de pago')}
            </p>
            {row.contract_number && <p className="mt-1 text-xs text-subtle">Contrato n.º {row.contract_number}</p>}
          </li>
        ))}
      </ul>
    </Panel>
  )
}

function BillingDialog({ clientId, row }: { clientId: string; row: ClientBilling }) {
  const [open, setOpen] = React.useState(false)
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="ghost">
          Editar
        </Button>
      </DialogTrigger>
      <DialogContent title={`Condiciones con ${row.business_name}`}>
        <BillingForm clientId={clientId} row={row} onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  )
}

function BillingForm({ clientId, row, onDone }: { clientId: string; row: ClientBilling; onDone: () => void }) {
  const form = useForm<ClientBillingInput>({
    resolver: zodResolver(clientBillingSchema) as never,
    defaultValues: { payment_terms: row.payment_terms ?? '', contract_number: row.contract_number ?? '' },
  })
  const { onSubmit, pending, formError } = useActionForm(form, (v) => saveClientBilling(row.business_id, clientId, v), {
    onSuccess: onDone,
  })
  const e = form.formState.errors
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <FormError message={formError} />
      <Field
        label="Condiciones de pago"
        htmlFor="cb-terms"
        hint={row.default_terms ? 'Vacías: se usan las del negocio' : 'Vacías: la factura sale sin condiciones'}
        error={e.payment_terms?.message}
      >
        <Textarea
          {...fieldAria('cb-terms', e.payment_terms?.message, true)}
          {...form.register('payment_terms')}
          rows={5}
        />
      </Field>
      <Field label="Contrato n.º" htmlFor="cb-contract" error={e.contract_number?.message}>
        <Input {...fieldAria('cb-contract', e.contract_number?.message)} {...form.register('contract_number')} />
      </Field>
      <DialogFooter>
        <Button type="submit" variant="primary" loading={pending}>
          Guardar
        </Button>
      </DialogFooter>
    </form>
  )
}
