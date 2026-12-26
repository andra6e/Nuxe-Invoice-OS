'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'
import type { z } from 'zod'
import { useActionForm } from '@/components/forms/use-action-form'
import { Button } from '@/components/ui/button'
import { Field, fieldAria, FormError, Input, NativeSelect } from '@/components/ui/field'
import { Panel, PanelHeader } from '@/components/ui/panel'
import { organizationSchema } from '@/lib/schemas'
import { cn } from '@/lib/utils'
import { updateOrganization } from '@/server/actions/settings'
import type { Currency, Organization } from '@/server/types'

type Values = z.input<typeof organizationSchema>

const TIMEZONES = [
  'America/Tegucigalpa',
  'America/Guatemala',
  'America/El_Salvador',
  'America/Managua',
  'America/Costa_Rica',
  'America/Mexico_City',
  'America/Bogota',
  'America/New_York',
  'America/Chicago',
  'America/Los_Angeles',
  'Europe/Madrid',
  'UTC',
]

const RECOGNITION = [
  {
    value: 'service_period',
    title: 'Por período de servicio (recomendado)',
    detail: 'Mide la producción: una factura por el trabajo de diciembre cuenta en diciembre aunque se emita en enero.',
  },
  {
    value: 'issue_date',
    title: 'Por fecha de emisión',
    detail: 'El ingreso cuenta en el mes en que se emitió la factura.',
  },
] as const

export function OrganizationForm({ org, currencies }: { org: Organization; currencies: Currency[] }) {
  const form = useForm<Values>({
    resolver: zodResolver(organizationSchema) as never,
    defaultValues: {
      name: org.name,
      reporting_currency: org.reporting_currency,
      timezone: org.timezone,
      revenue_recognition: org.revenue_recognition,
    },
  })
  const { onSubmit, pending, formError } = useActionForm(form, (v) => updateOrganization(org.id, v), {
    onSuccess: () => form.reset(form.getValues()),
  })
  const e = form.formState.errors
  const zones = TIMEZONES.includes(org.timezone) ? TIMEZONES : [org.timezone, ...TIMEZONES]
  const recognition = useWatch({ control: form.control, name: 'revenue_recognition' })

  return (
    <Panel>
      <PanelHeader title="Organización" description="Ajustes comunes a todos los negocios" />
      <form onSubmit={onSubmit} noValidate className="space-y-5 px-5 pb-5">
        <FormError message={formError} />
        <div className="grid gap-4 md:grid-cols-3">
          <Field label="Nombre" htmlFor="o-name" error={e.name?.message}>
            <Input {...fieldAria('o-name', e.name?.message)} {...form.register('name')} />
          </Field>
          <Field
            label="Moneda de consolidación"
            htmlFor="o-currency"
            hint="Los reportes de todos los negocios se suman en esta moneda"
            error={e.reporting_currency?.message}
          >
            <NativeSelect
              {...fieldAria('o-currency', e.reporting_currency?.message, true)}
              {...form.register('reporting_currency')}
            >
              {currencies.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} · {c.name}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <Field
            label="Zona horaria"
            htmlFor="o-tz"
            hint="Define qué día es «hoy» y el cierre de cada mes"
            error={e.timezone?.message}
          >
            <NativeSelect {...fieldAria('o-tz', e.timezone?.message, true)} {...form.register('timezone')}>
              {zones.map((z) => (
                <option key={z} value={z}>
                  {z.replace('_', ' ')}
                </option>
              ))}
            </NativeSelect>
          </Field>
        </div>

        <fieldset>
          <legend className="mb-2 text-xs font-medium text-muted">
            Base principal de ingresos (resultado operativo y margen)
          </legend>
          <div className="grid gap-2 md:grid-cols-2">
            {RECOGNITION.map((r) => (
              <label
                key={r.value}
                className={cn(
                  'flex cursor-pointer gap-3 rounded-xl border px-4 py-3 transition-colors',
                  recognition === r.value ? 'border-accent/50 bg-accent-soft' : 'border-border hover:bg-surface-2',
                )}
              >
                <input
                  type="radio"
                  value={r.value}
                  {...form.register('revenue_recognition')}
                  className="mt-0.5 size-4 accent-[var(--accent)]"
                />
                <span>
                  <span className="block text-[13px] font-medium text-fg">{r.title}</span>
                  <span className="block text-xs text-muted">{r.detail}</span>
                </span>
              </label>
            ))}
          </div>
          <p className="mt-2 text-xs text-subtle">
            La facturación emitida y el flujo de caja (por fecha de cada pago) se reportan siempre aparte, sin
            mezclarse. Esta opción solo cambia cómo se agrupan los reportes; nunca modifica facturas ni pagos.
          </p>
        </fieldset>

        <div className="flex justify-end">
          <Button type="submit" variant="primary" loading={pending} disabled={!form.formState.isDirty}>
            Guardar
          </Button>
        </div>
      </form>
    </Panel>
  )
}
