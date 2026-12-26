'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowDown, ArrowUp, Landmark, Plus, Trash2 } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useFieldArray, useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import { useActionForm } from '@/components/forms/use-action-form'
import { Button } from '@/components/ui/button'
import { Field, fieldAria, FormError, Input, NativeSelect, Textarea } from '@/components/ui/field'
import { Panel, PanelHeader } from '@/components/ui/panel'
import { businessSchema } from '@/lib/schemas'
import { updateBusiness } from '@/server/actions/businesses'
import type { Business, Currency } from '@/server/types'
import { AccentPicker } from './accent-picker'

/** En el formulario cada método de pago se edita como título + texto (una línea por renglón). */
const formSchema = businessSchema.extend({
  active: z.boolean(),
  payment_instructions: z
    .array(z.object({ title: z.string().trim().min(1, 'Ponle un título').max(80), text: z.string().max(2400) }))
    .max(8, 'Máximo 8 métodos de pago'),
})
type FormValues = z.input<typeof formSchema>

export function BusinessSettingsForm({ business, currencies }: { business: Business; currencies: Currency[] }) {
  const router = useRouter()
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema) as never,
    defaultValues: {
      name: business.name,
      slug: business.slug,
      invoice_prefix: business.invoice_prefix,
      base_currency: business.base_currency,
      default_due_days: business.default_due_days,
      accent: business.accent,
      legal_name: business.legal_name ?? '',
      tax_id: business.tax_id ?? '',
      address: business.address ?? '',
      email: business.email ?? '',
      phone: business.phone ?? '',
      default_terms: business.default_terms ?? '',
      active: business.active,
      payment_instructions: business.payment_instructions.map((m) => ({ title: m.title, text: m.lines.join('\n') })),
    },
  })
  const methods = useFieldArray({ control: form.control, name: 'payment_instructions' })

  const { onSubmit, pending, formError } = useActionForm(
    form,
    (v) =>
      updateBusiness(business.id, {
        ...v,
        payment_instructions: v.payment_instructions.map((m) => ({
          title: m.title,
          lines: m.text
            .split('\n')
            .map((l) => l.trim())
            .filter(Boolean),
        })),
      }),
    {
      onSuccess: (b) => {
        form.reset(form.getValues())
        if (b.slug !== business.slug) router.replace(`/businesses/${b.slug}/settings`)
      },
    },
  )
  const e = form.formState.errors

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <FormError message={formError} />

      <Panel>
        <PanelHeader title="General" description="Identidad y reglas de facturación del negocio" />
        <div className="grid gap-4 px-5 pb-5 md:grid-cols-2">
          <Field label="Nombre" htmlFor="b-name" error={e.name?.message}>
            <Input {...fieldAria('b-name', e.name?.message)} {...form.register('name')} />
          </Field>
          <Field label="Dirección corta" htmlFor="b-slug" hint="Aparece en la URL" error={e.slug?.message}>
            <Input {...fieldAria('b-slug', e.slug?.message, true)} {...form.register('slug')} className="font-mono" />
          </Field>
          <Field
            label="Prefijo de facturas"
            htmlFor="b-prefix"
            hint="Se usa en las facturas nuevas"
            error={e.invoice_prefix?.message}
          >
            <Input
              {...fieldAria('b-prefix', e.invoice_prefix?.message, true)}
              {...form.register('invoice_prefix')}
              className="font-mono uppercase"
              maxLength={6}
            />
          </Field>
          <Field label="Moneda base" htmlFor="b-currency" error={e.base_currency?.message}>
            <NativeSelect {...fieldAria('b-currency', e.base_currency?.message)} {...form.register('base_currency')}>
              {currencies.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} · {c.name}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <Field label="Plazo de pago por defecto (días)" htmlFor="b-due" error={e.default_due_days?.message}>
            <Input
              {...fieldAria('b-due', e.default_due_days?.message)}
              {...form.register('default_due_days')}
              type="number"
              inputMode="numeric"
              min={0}
              max={365}
            />
          </Field>
          <Field label="Color" htmlFor="b-accent" error={e.accent?.message}>
            <AccentPicker
              id="b-accent"
              value={useWatch({ control: form.control, name: 'accent' })}
              onChange={(v) => form.setValue('accent', v, { shouldDirty: true })}
            />
          </Field>
          <label className="flex items-center gap-2.5 text-[13px] text-fg md:col-span-2">
            <input type="checkbox" {...form.register('active')} className="size-4 accent-[var(--accent)]" />
            Negocio activo
            <span className="text-xs text-muted">· los inactivos no permiten facturas nuevas</span>
          </label>
        </div>
      </Panel>

      <Panel>
        <PanelHeader title="Datos fiscales y de contacto" description="Salen en el encabezado de las facturas" />
        <div className="grid gap-4 px-5 pb-5 md:grid-cols-2">
          <Field label="Razón social" htmlFor="b-legal" error={e.legal_name?.message}>
            <Input {...fieldAria('b-legal', e.legal_name?.message)} {...form.register('legal_name')} />
          </Field>
          <Field label="RTN / identificación fiscal" htmlFor="b-tax" error={e.tax_id?.message}>
            <Input {...fieldAria('b-tax', e.tax_id?.message)} {...form.register('tax_id')} />
          </Field>
          <Field label="Correo" htmlFor="b-email" error={e.email?.message}>
            <Input
              {...fieldAria('b-email', e.email?.message)}
              {...form.register('email')}
              type="email"
              autoComplete="off"
            />
          </Field>
          <Field label="Teléfono" htmlFor="b-phone" error={e.phone?.message}>
            <Input {...fieldAria('b-phone', e.phone?.message)} {...form.register('phone')} type="tel" />
          </Field>
          <Field label="Dirección" htmlFor="b-address" error={e.address?.message} className="md:col-span-2">
            <Textarea {...fieldAria('b-address', e.address?.message)} {...form.register('address')} rows={2} />
          </Field>
          <Field
            label="Términos por defecto"
            htmlFor="b-terms"
            hint="Texto al pie de cada factura nueva"
            error={e.default_terms?.message}
            className="md:col-span-2"
          >
            <Textarea
              {...fieldAria('b-terms', e.default_terms?.message, true)}
              {...form.register('default_terms')}
              rows={3}
            />
          </Field>
        </div>
      </Panel>

      <Panel>
        <PanelHeader
          icon={<Landmark />}
          title="Métodos de pago"
          description="Lo que el cliente ve para pagarte: banco, número de cuenta, PayPal, etc."
          actions={
            <Button
              type="button"
              size="sm"
              onClick={() => methods.append({ title: '', text: '' })}
              disabled={methods.fields.length >= 8}
            >
              <Plus /> Agregar
            </Button>
          }
        />
        <div className="space-y-3 px-5 pb-5">
          {methods.fields.length === 0 && (
            <p className="rounded-xl border border-dashed border-border px-4 py-6 text-center text-[13px] text-muted">
              Sin métodos de pago. Agrega al menos uno antes de emitir facturas.
            </p>
          )}
          {methods.fields.map((f, i) => {
            const err = e.payment_instructions?.[i]
            return (
              <div
                key={f.id}
                className="grid gap-3 rounded-xl border border-border bg-surface-2/40 p-4 md:grid-cols-[220px_1fr_auto]"
              >
                <Field label="Título" htmlFor={`pm-${i}-title`} error={err?.title?.message}>
                  <Input
                    {...fieldAria(`pm-${i}-title`, err?.title?.message)}
                    {...form.register(`payment_instructions.${i}.title`)}
                    placeholder="BAC · Cuenta en USD"
                  />
                </Field>
                <Field label="Detalle (una línea por renglón)" htmlFor={`pm-${i}-text`} error={err?.text?.message}>
                  <Textarea
                    {...fieldAria(`pm-${i}-text`, err?.text?.message)}
                    {...form.register(`payment_instructions.${i}.text`)}
                    rows={3}
                    placeholder={'Titular: …\nCuenta: …\nSWIFT: …'}
                    className="font-mono text-[12.5px]"
                  />
                </Field>
                <div className="flex gap-1 md:flex-col md:pt-6">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Subir"
                    disabled={i === 0}
                    onClick={() => methods.move(i, i - 1)}
                  >
                    <ArrowUp />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Bajar"
                    disabled={i === methods.fields.length - 1}
                    onClick={() => methods.move(i, i + 1)}
                  >
                    <ArrowDown />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Quitar"
                    onClick={() => methods.remove(i)}
                    className="hover:text-danger"
                  >
                    <Trash2 />
                  </Button>
                </div>
              </div>
            )
          })}
        </div>
      </Panel>

      <div className="sticky bottom-[calc(5rem+env(safe-area-inset-bottom))] z-10 flex justify-end md:bottom-4">
        <div className="flex items-center gap-3 rounded-[14px] border border-border bg-surface/95 p-2 pl-4 shadow-pop backdrop-blur">
          <span className="text-xs text-muted">
            {form.formState.isDirty ? 'Hay cambios sin guardar' : 'Todo guardado'}
          </span>
          <Button type="submit" variant="primary" loading={pending} disabled={!form.formState.isDirty}>
            Guardar cambios
          </Button>
        </div>
      </div>
    </form>
  )
}
