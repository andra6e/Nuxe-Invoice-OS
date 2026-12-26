'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { Plus } from 'lucide-react'
import { useRouter, useSearchParams } from 'next/navigation'
import * as React from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { useActionForm, useIdempotencyKey } from '@/components/forms/use-action-form'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogTrigger } from '@/components/ui/dialog'
import { Field, fieldAria, FormError, Input, NativeSelect } from '@/components/ui/field'
import { businessSchema, type BusinessInput } from '@/lib/schemas'
import { createBusiness } from '@/server/actions/businesses'
import type { Currency } from '@/server/types'
import { AccentPicker } from './accent-picker'

const defaults: BusinessInput = {
  name: '',
  slug: '',
  invoice_prefix: '',
  base_currency: 'USD',
  default_due_days: 30,
  accent: '#2BD2C1',
  legal_name: '',
  tax_id: '',
  address: '',
  email: '',
  phone: '',
  default_terms: '',
}

export function NewBusinessDialog({ orgId, currencies }: { orgId: string; currencies: Currency[] }) {
  const router = useRouter()
  const params = useSearchParams()
  const [open, setOpen] = React.useState(params.get('nuevo') === '1')
  const [idemKey, renewKey] = useIdempotencyKey()
  const form = useForm<BusinessInput>({ resolver: zodResolver(businessSchema) as never, defaultValues: defaults })
  const { onSubmit, pending, formError, setFormError } = useActionForm(form, (v) => createBusiness(orgId, idemKey, v), {
    onSuccess: (b) => {
      setOpen(false)
      form.reset(defaults)
      renewKey()
      router.push(`/businesses/${b.slug}/settings`)
    },
  })
  const e = form.formState.errors

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o)
        if (!o) {
          setFormError(null)
          if (params.get('nuevo')) router.replace('/businesses')
        }
      }}
    >
      <DialogTrigger asChild>
        <Button variant="primary">
          <Plus /> Nuevo negocio
        </Button>
      </DialogTrigger>
      <DialogContent
        title="Nuevo negocio"
        description="Lo demás (datos fiscales, métodos de pago) se completa después."
      >
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <FormError message={formError} />
          <Field label="Nombre" htmlFor="nb-name" error={e.name?.message}>
            <Input
              {...fieldAria('nb-name', e.name?.message)}
              {...form.register('name')}
              placeholder="Nuxe Productions"
              autoFocus
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Prefijo de facturas"
              htmlFor="nb-prefix"
              hint="2 a 6 letras. Ej.: INV, EC"
              error={e.invoice_prefix?.message}
            >
              <Input
                {...fieldAria('nb-prefix', e.invoice_prefix?.message, true)}
                {...form.register('invoice_prefix')}
                placeholder="INV"
                className="font-mono uppercase"
                maxLength={6}
              />
            </Field>
            <Field label="Moneda base" htmlFor="nb-currency" error={e.base_currency?.message}>
              <NativeSelect {...fieldAria('nb-currency', e.base_currency?.message)} {...form.register('base_currency')}>
                {currencies.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} · {c.name}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label="Plazo de pago (días)" htmlFor="nb-due" error={e.default_due_days?.message}>
              <Input
                {...fieldAria('nb-due', e.default_due_days?.message)}
                {...form.register('default_due_days')}
                type="number"
                inputMode="numeric"
                min={0}
                max={365}
              />
            </Field>
            <Field label="Color" htmlFor="nb-accent" error={e.accent?.message}>
              <AccentPicker
                id="nb-accent"
                value={useWatch({ control: form.control, name: 'accent' })}
                onChange={(v) => form.setValue('accent', v, { shouldDirty: true })}
              />
            </Field>
          </div>
          <DialogFooter>
            <Button type="submit" variant="primary" loading={pending}>
              Crear negocio
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
