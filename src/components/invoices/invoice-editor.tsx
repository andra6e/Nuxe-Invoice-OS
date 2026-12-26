'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { CalendarRange, Link2, Plus, Trash2, TriangleAlert } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import * as React from 'react'
import { useFieldArray, useForm, useWatch } from 'react-hook-form'
import { useActionForm, useIdempotencyKey } from '@/components/forms/use-action-form'
import { InvoiceFrame } from '@/components/invoices/invoice-frame'
import { Button } from '@/components/ui/button'
import { Field, fieldAria, FormError, Input, NativeSelect, Textarea } from '@/components/ui/field'
import { Panel, PanelHeader } from '@/components/ui/panel'
import { Segmented } from '@/components/ui/segmented'
import { formatMoney } from '@/lib/format'
import { calculateInvoice } from '@/lib/invoice-calc'
import type { InvoiceDocument } from '@/lib/invoice-document'
import { invoiceDraftSchema, type InvoiceDraftInput } from '@/lib/schemas'
import { cn } from '@/lib/utils'
import { saveInvoiceDraft } from '@/server/actions/invoices'
import type { InvoiceDetail, InvoiceOptions } from '@/server/types'

type Line = InvoiceDraftInput['items'][number]

const emptyLine = (): Line => ({
  end_client_id: '',
  service_id: '',
  item_type: 'service',
  description: '',
  quantity: '1',
  unit_price: '',
  line_discount: '',
  drive_url: '',
  notes: '',
  service_period_start: '',
  service_period_end: '',
})

const ITEM_TYPE_LABEL = {
  service: 'Servicio',
  expense_reimbursement: 'Reembolso de gasto',
  other: 'Otro',
} as const

/** Primer y último día del mes de `today` desplazado `offset` meses. */
function monthRange(today: string, offset: number) {
  const [y, m] = today.split('-').map(Number) as [number, number]
  const day = (d: Date) => d.toISOString().slice(0, 10)
  return [day(new Date(Date.UTC(y, m - 1 + offset, 1))), day(new Date(Date.UTC(y, m + offset, 0)))] as const
}

function useDebounced<T>(value: T, ms: number) {
  const [debounced, setDebounced] = React.useState(value)
  React.useEffect(() => {
    const t = setTimeout(() => setDebounced(value), ms)
    return () => clearTimeout(t)
  }, [value, ms])
  return debounced
}

function toFormValues(options: InvoiceOptions, invoice: InvoiceDetail | null): InvoiceDraftInput {
  if (!invoice) {
    return {
      client_id: '',
      currency: options.business.base_currency,
      issue_date: '',
      due_date: '',
      service_period_start: '',
      service_period_end: '',
      contract_number: '',
      invoice_discount: '',
      notes: '',
      terms: options.business.default_terms ?? '',
      internal_notes: '',
      tax_rate_ids: [],
      items: [emptyLine()],
    }
  }
  return {
    client_id: invoice.client_id,
    currency: invoice.currency,
    issue_date: invoice.issue_date ?? '',
    due_date: invoice.due_date ?? '',
    service_period_start: invoice.service_period_start ?? '',
    service_period_end: invoice.service_period_end ?? '',
    contract_number: invoice.contract_number ?? '',
    invoice_discount: Number(invoice.invoice_discount) ? invoice.invoice_discount : '',
    notes: invoice.notes ?? '',
    terms: invoice.terms ?? '',
    internal_notes: invoice.internal_notes ?? '',
    tax_rate_ids: invoice.tax_rate_ids.filter(Boolean),
    items: invoice.items.map((i) => ({
      end_client_id: i.end_client_id ?? '',
      service_id: i.service_id ?? '',
      item_type: i.item_type,
      description: i.description,
      quantity: i.quantity,
      unit_price: i.unit_price,
      line_discount: Number(i.line_discount) ? i.line_discount : '',
      drive_url: i.drive_url ?? '',
      notes: i.notes ?? '',
      service_period_start: i.service_period_start ?? '',
      service_period_end: i.service_period_end ?? '',
    })),
  }
}

/** Condiciones y contrato del cliente; sin condiciones propias valen las del negocio. */
function clientDefaults(options: InvoiceOptions, clientId: string) {
  const client = options.clients.find((c) => c.id === clientId)
  return {
    terms: client?.payment_terms ?? options.business.default_terms ?? '',
    contract_number: client?.contract_number ?? '',
  }
}

export function InvoiceEditor({
  options,
  invoice = null,
  initialClientId,
}: {
  options: InvoiceOptions
  invoice?: InvoiceDetail | null
  initialClientId?: string
}) {
  const router = useRouter()
  const [idemKey] = useIdempotencyKey()
  const [tab, setTab] = React.useState<'form' | 'preview'>('form')

  const defaults = React.useMemo(() => {
    const values = toFormValues(options, invoice)
    if (!invoice && initialClientId && options.clients.some((c) => c.id === initialClientId)) {
      values.client_id = initialClientId
      Object.assign(values, clientDefaults(options, initialClientId))
    }
    return values
  }, [options, invoice, initialClientId])

  const form = useForm<InvoiceDraftInput>({
    resolver: zodResolver(invoiceDraftSchema) as never,
    defaultValues: defaults,
  })
  const items = useFieldArray({ control: form.control, name: 'items' })
  const { onSubmit, pending, formError } = useActionForm(
    form,
    (v) =>
      saveInvoiceDraft(
        invoice
          ? { id: invoice.id, version: invoice.version }
          : { businessId: options.business.id, idempotencyKey: idemKey },
        v,
      ),
    { onSuccess: ({ id }) => router.push(`/invoices/${id}`) },
  )

  const values = useWatch({ control: form.control }) as InvoiceDraftInput
  const e = form.formState.errors

  const currency = options.currencies.find((c) => c.code === values.currency)
  const decimals = currency?.decimals ?? 2
  const client = options.clients.find((c) => c.id === values.client_id)
  const clients = options.clients.filter((c) => c.status !== 'archived' || c.id === invoice?.client_id)
  const taxRates = options.tax_rates.filter((t) => t.active || values.tax_rate_ids.includes(t.id))
  const chosenTaxes = options.tax_rates.filter((t) => values.tax_rate_ids.includes(t.id))
  const calc = calculateInvoice(values.items as never, values.invoice_discount, chosenTaxes, decimals)
  const linePeriods = values.items.filter((l) => l.service_period_start && l.service_period_end).length
  const allLinesDated = linePeriods > 0 && linePeriods === values.items.length
  const missingPeriod = !values.service_period_start && !values.service_period_end && !allLinesDated

  // `values` es un objeto nuevo en cada render: la vista previa se rehace solo cuando cambia su contenido.
  const snapshot = useDebounced(JSON.stringify(values), 350)
  const preview = React.useMemo(
    () => buildPreview(options, JSON.parse(snapshot) as InvoiceDraftInput),
    [options, snapshot],
  )

  function pickClient(id: string) {
    // Se cambian solo si siguen siendo los propuestos para el cliente anterior: lo escrito a mano no se pisa.
    const before = clientDefaults(options, form.getValues('client_id'))
    const after = clientDefaults(options, id)
    for (const key of ['terms', 'contract_number'] as const) {
      if ((form.getValues(key) ?? '') === before[key]) form.setValue(key, after[key], { shouldDirty: true })
    }
    form.setValue('client_id', id, { shouldDirty: true, shouldValidate: form.formState.isSubmitted })
    // Los clientes finales son de la agencia anterior: no se arrastran a otro cliente.
    form.getValues('items').forEach((_, i) => form.setValue(`items.${i}.end_client_id`, ''))
  }

  function pickService(index: number, id: string) {
    form.setValue(`items.${index}.service_id`, id, { shouldDirty: true })
    const service = options.services.find((s) => s.id === id)
    if (!service) return
    const line = form.getValues(`items.${index}`)
    if (!line.description) form.setValue(`items.${index}.description`, service.name, { shouldDirty: true })
    // El precio sugerido solo se propone en su propia moneda: no se convierte.
    if (!line.unit_price && service.default_price !== null && service.currency === values.currency) {
      form.setValue(`items.${index}.unit_price`, Number(service.default_price).toFixed(decimals), {
        shouldDirty: true,
      })
    }
  }

  function setPeriod(offset: number) {
    const [from, to] = monthRange(options.today, offset)
    form.setValue('service_period_start', from, { shouldDirty: true })
    form.setValue('service_period_end', to, { shouldDirty: true })
    form.clearErrors(['service_period_start', 'service_period_end'])
  }

  const money = (v: string) => formatMoney(v, values.currency)

  return (
    <div className="space-y-4">
      <Segmented
        label="Vista"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'form', label: 'Datos' },
          { value: 'preview', label: 'Vista previa' },
        ]}
        className="xl:hidden"
      />
      <div className="grid items-start grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <form onSubmit={onSubmit} noValidate className={cn('min-w-0 space-y-4', tab !== 'form' && 'hidden xl:block')}>
          <FormError message={formError} />

          <Panel>
            <PanelHeader
              title="Cliente y fechas"
              description={
                invoice
                  ? 'El número se asigna al emitir.'
                  : `El número se asigna al emitir. El siguiente es ${options.next_number}.`
              }
            />
            <div className="grid gap-4 border-t border-border px-5 py-4 sm:grid-cols-2">
              <Field label="Cliente" htmlFor="inv-client" error={e.client_id?.message} className="sm:col-span-2">
                <NativeSelect
                  {...fieldAria('inv-client', e.client_id?.message)}
                  value={values.client_id}
                  onChange={(ev) => pickClient(ev.target.value)}
                >
                  <option value="">Elige un cliente</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                      {c.client_type === 'agency' ? ' · agencia' : ''}
                    </option>
                  ))}
                </NativeSelect>
                {clients.length === 0 && (
                  <p className="text-xs text-subtle">
                    Este negocio aún no tiene clientes.{' '}
                    <Link href="/clients" className="text-accent hover:underline">
                      Crea uno primero
                    </Link>
                    .
                  </p>
                )}
              </Field>
              <Field label="Moneda" htmlFor="inv-currency" error={e.currency?.message}>
                <NativeSelect {...fieldAria('inv-currency', e.currency?.message)} {...form.register('currency')}>
                  {options.currencies.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code} · {c.name}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              <Field
                label="Contrato n.º"
                htmlFor="inv-contract"
                hint="Opcional: solo aparece si lo escribes"
                error={e.contract_number?.message}
              >
                <Input
                  {...fieldAria('inv-contract', e.contract_number?.message, true)}
                  {...form.register('contract_number')}
                />
              </Field>
              <Field
                label="Fecha de emisión"
                htmlFor="inv-issue"
                hint="Vacía: el día que la emitas"
                error={e.issue_date?.message}
              >
                <Input
                  type="date"
                  {...fieldAria('inv-issue', e.issue_date?.message, true)}
                  {...form.register('issue_date')}
                />
              </Field>
              <Field
                label="Vencimiento"
                htmlFor="inv-due"
                hint={`Vacío: ${options.business.default_due_days} días después de la emisión`}
                error={e.due_date?.message}
              >
                <Input
                  type="date"
                  {...fieldAria('inv-due', e.due_date?.message, true)}
                  {...form.register('due_date')}
                />
              </Field>

              <fieldset className="space-y-2 sm:col-span-2">
                <legend className="flex w-full flex-wrap items-center gap-2 text-xs font-medium text-muted">
                  <CalendarRange className="size-3.5" aria-hidden />
                  Período de servicio
                  <span className="ml-auto flex gap-1">
                    <Button type="button" size="sm" variant="ghost" onClick={() => setPeriod(-1)}>
                      Mes anterior
                    </Button>
                    <Button type="button" size="sm" variant="ghost" onClick={() => setPeriod(0)}>
                      Este mes
                    </Button>
                  </span>
                </legend>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Desde" htmlFor="inv-from" error={e.service_period_start?.message}>
                    <Input
                      type="date"
                      {...fieldAria('inv-from', e.service_period_start?.message)}
                      {...form.register('service_period_start')}
                    />
                  </Field>
                  <Field label="Hasta" htmlFor="inv-to" error={e.service_period_end?.message}>
                    <Input
                      type="date"
                      {...fieldAria('inv-to', e.service_period_end?.message)}
                      {...form.register('service_period_end')}
                    />
                  </Field>
                </div>
                {allLinesDated && (
                  <p className="text-xs text-subtle">
                    Cada línea tiene su período: el de la factura irá de la primera fecha a la última.
                  </p>
                )}
                {missingPeriod && (
                  <p className="flex items-start gap-1.5 text-xs text-expense">
                    <TriangleAlert className="mt-px size-3.5 shrink-0" aria-hidden />
                    Sin período: esta factura no podrá ubicarse en el mes en que se hizo el trabajo.
                  </p>
                )}
              </fieldset>
            </div>
          </Panel>

          <Panel>
            <PanelHeader title="Líneas" description={`Importes en ${values.currency}, con punto decimal.`} />
            <ol className="border-t border-border">
              {items.fields.map((field, i) => {
                const le = e.items?.[i]
                const line = values.items[i]
                const services = options.services.filter((s) => s.active || s.id === line?.service_id)
                return (
                  <li key={field.id} className="space-y-3 border-b border-border px-5 py-4 last:border-0">
                    <div className="flex items-center gap-2">
                      <span className="num text-xs font-medium text-subtle">Línea {i + 1}</span>
                      <span className="num ml-auto text-[13px] font-medium text-fg">
                        {calc.lines[i] ? money(calc.lines[i]!) : '—'}
                      </span>
                      <Button
                        type="button"
                        size="icon-sm"
                        variant="ghost"
                        aria-label={`Quitar línea ${i + 1}`}
                        onClick={() => items.remove(i)}
                      >
                        <Trash2 />
                      </Button>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Field label="Servicio del catálogo" htmlFor={`it-${i}-service`}>
                        <NativeSelect
                          id={`it-${i}-service`}
                          value={line?.service_id ?? ''}
                          onChange={(ev) => pickService(i, ev.target.value)}
                        >
                          <option value="">Ninguno</option>
                          {services.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name}
                            </option>
                          ))}
                        </NativeSelect>
                      </Field>
                      {client?.client_type === 'agency' ? (
                        <Field label="Cliente final" htmlFor={`it-${i}-end`} error={le?.end_client_id?.message}>
                          <NativeSelect
                            {...fieldAria(`it-${i}-end`, le?.end_client_id?.message)}
                            {...form.register(`items.${i}.end_client_id`)}
                          >
                            <option value="">Servicios generales</option>
                            {client.end_clients.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.name}
                              </option>
                            ))}
                          </NativeSelect>
                        </Field>
                      ) : (
                        <Field label="Tipo" htmlFor={`it-${i}-type`}>
                          <NativeSelect id={`it-${i}-type`} {...form.register(`items.${i}.item_type`)}>
                            {Object.entries(ITEM_TYPE_LABEL).map(([value, label]) => (
                              <option key={value} value={value}>
                                {label}
                              </option>
                            ))}
                          </NativeSelect>
                        </Field>
                      )}
                    </div>
                    <Field label="Descripción" htmlFor={`it-${i}-desc`} error={le?.description?.message}>
                      <Textarea
                        {...fieldAria(`it-${i}-desc`, le?.description?.message)}
                        {...form.register(`items.${i}.description`)}
                        rows={2}
                        className="min-h-14"
                      />
                    </Field>
                    <div className="grid grid-cols-3 gap-3">
                      <Field label="Cantidad" htmlFor={`it-${i}-qty`} error={le?.quantity?.message}>
                        <Input
                          {...fieldAria(`it-${i}-qty`, le?.quantity?.message)}
                          {...form.register(`items.${i}.quantity`)}
                          inputMode="decimal"
                          className="num"
                        />
                      </Field>
                      <Field label="Precio" htmlFor={`it-${i}-price`} error={le?.unit_price?.message}>
                        <Input
                          {...fieldAria(`it-${i}-price`, le?.unit_price?.message)}
                          {...form.register(`items.${i}.unit_price`)}
                          inputMode="decimal"
                          placeholder="0.00"
                          className="num"
                        />
                      </Field>
                      <Field label="Descuento" htmlFor={`it-${i}-disc`} error={le?.line_discount?.message}>
                        <Input
                          {...fieldAria(`it-${i}-disc`, le?.line_discount?.message)}
                          {...form.register(`items.${i}.line_discount`)}
                          inputMode="decimal"
                          placeholder="0.00"
                          className="num"
                        />
                      </Field>
                    </div>
                    <details
                      open={
                        !!(line?.drive_url || line?.notes || line?.service_period_start || le?.drive_url) ||
                        !!le?.service_period_end
                      }
                    >
                      <summary className="flex w-fit cursor-pointer items-center gap-1.5 text-xs text-muted hover:text-fg">
                        <Link2 className="size-3.5" aria-hidden /> Entrega, nota y período propio
                      </summary>
                      <div className="mt-3 grid gap-3 sm:grid-cols-2">
                        {client?.client_type === 'agency' && (
                          <Field label="Tipo" htmlFor={`it-${i}-type`}>
                            <NativeSelect id={`it-${i}-type`} {...form.register(`items.${i}.item_type`)}>
                              {Object.entries(ITEM_TYPE_LABEL).map(([value, label]) => (
                                <option key={value} value={value}>
                                  {label}
                                </option>
                              ))}
                            </NativeSelect>
                          </Field>
                        )}
                        <Field label="Enlace de Drive" htmlFor={`it-${i}-url`} error={le?.drive_url?.message}>
                          <Input
                            {...fieldAria(`it-${i}-url`, le?.drive_url?.message)}
                            {...form.register(`items.${i}.drive_url`)}
                            type="url"
                            placeholder="https://drive.google.com/…"
                          />
                        </Field>
                        <Field label="Nota de la línea" htmlFor={`it-${i}-notes`} error={le?.notes?.message}>
                          <Input
                            {...fieldAria(`it-${i}-notes`, le?.notes?.message)}
                            {...form.register(`items.${i}.notes`)}
                          />
                        </Field>
                        <Field
                          label="Período de esta línea, desde"
                          htmlFor={`it-${i}-from`}
                          hint="Solo si es distinto al de la factura"
                          error={le?.service_period_start?.message}
                        >
                          <Input
                            type="date"
                            {...fieldAria(`it-${i}-from`, le?.service_period_start?.message, true)}
                            {...form.register(`items.${i}.service_period_start`)}
                          />
                        </Field>
                        <Field label="Hasta" htmlFor={`it-${i}-to`} error={le?.service_period_end?.message}>
                          <Input
                            type="date"
                            {...fieldAria(`it-${i}-to`, le?.service_period_end?.message)}
                            {...form.register(`items.${i}.service_period_end`)}
                          />
                        </Field>
                      </div>
                    </details>
                  </li>
                )
              })}
            </ol>
            <div className="border-t border-border px-5 py-3">
              <Button type="button" variant="secondary" onClick={() => items.append(emptyLine())}>
                <Plus /> Agregar línea
              </Button>
            </div>
          </Panel>

          <Panel>
            <PanelHeader title="Totales" />
            <div className="grid gap-4 border-t border-border px-5 py-4 sm:grid-cols-2">
              <div className="space-y-4">
                <Field
                  label="Descuento general"
                  htmlFor="inv-discount"
                  error={calc.discountTooHigh ? 'Supera el subtotal' : e.invoice_discount?.message}
                >
                  <Input
                    {...fieldAria('inv-discount', calc.discountTooHigh ? 'x' : e.invoice_discount?.message)}
                    {...form.register('invoice_discount')}
                    inputMode="decimal"
                    placeholder="0.00"
                    className="num"
                  />
                </Field>
                <fieldset>
                  <legend className="mb-1.5 text-xs font-medium text-muted">Impuestos</legend>
                  {taxRates.length === 0 ? (
                    <p className="text-xs text-subtle">
                      Este negocio no tiene impuestos configurados. La factura sale sin impuesto.
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {taxRates.map((t) => (
                        <label key={t.id} className="flex cursor-pointer items-center gap-2 text-[13px] text-fg">
                          <input
                            type="checkbox"
                            value={t.id}
                            {...form.register('tax_rate_ids')}
                            className="size-4 accent-[var(--accent)]"
                          />
                          {t.name} ({t.rate} %)
                        </label>
                      ))}
                    </div>
                  )}
                </fieldset>
              </div>
              <dl className="num space-y-1.5 self-start text-[13px]">
                <Total label="Subtotal" value={money(calc.subtotal)} />
                {Number(calc.invoice_discount) > 0 && (
                  <Total label="Descuento" value={`−${money(calc.invoice_discount)}`} />
                )}
                {calc.taxes.map((t) => (
                  <Total key={t.id} label={`${t.name} (${t.rate} %)`} value={money(t.amount)} />
                ))}
                <div className="flex justify-between gap-4 border-t border-border pt-2 text-base font-semibold text-fg">
                  <dt>Total</dt>
                  <dd>{money(calc.total)}</dd>
                </div>
              </dl>
            </div>
          </Panel>

          <Panel>
            <PanelHeader title="Textos" />
            <div className="space-y-4 border-t border-border px-5 py-4">
              <Field label="Notas en la factura" htmlFor="inv-notes" error={e.notes?.message}>
                <Textarea {...fieldAria('inv-notes', e.notes?.message)} {...form.register('notes')} rows={2} />
              </Field>
              <Field label="Condiciones de pago" htmlFor="inv-terms" error={e.terms?.message}>
                <Textarea {...fieldAria('inv-terms', e.terms?.message)} {...form.register('terms')} rows={3} />
              </Field>
              <Field
                label="Notas internas"
                htmlFor="inv-internal"
                hint="Solo las ve tu equipo: no salen en la factura"
                error={e.internal_notes?.message}
              >
                <Textarea
                  {...fieldAria('inv-internal', e.internal_notes?.message, true)}
                  {...form.register('internal_notes')}
                  rows={2}
                />
              </Field>
            </div>
          </Panel>

          <div className="sticky bottom-[calc(5rem+env(safe-area-inset-bottom))] z-20 flex items-center justify-end gap-2 rounded-[16px] border border-border bg-surface/95 px-4 py-3 shadow-pop backdrop-blur md:bottom-4">
            <span className="num mr-auto text-[13px] text-muted">
              Total <strong className="text-fg">{money(calc.total)}</strong>
            </span>
            <Button asChild variant="ghost">
              <Link href={invoice ? `/invoices/${invoice.id}` : '/invoices'}>Cancelar</Link>
            </Button>
            <Button type="submit" variant="primary" loading={pending}>
              Guardar borrador
            </Button>
          </div>
        </form>

        <div className={cn('min-w-0 xl:sticky xl:top-20', tab !== 'preview' && 'hidden xl:block')}>
          <InvoiceFrame
            document={preview}
            state="draft"
            payment={{ paid: (0).toFixed(preview.decimals), balance: preview.total }}
            scrollClassName="xl:max-h-[calc(100dvh-10.5rem)] xl:overflow-y-auto"
          />
          <p className="mt-2 text-center text-xs text-subtle">
            Vista previa. Los importes definitivos los calcula el sistema al guardar.
          </p>
        </div>
      </div>
    </div>
  )
}

function Total({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-muted">{label}</dt>
      <dd className="text-fg">{value}</dd>
    </div>
  )
}

/** El mismo documento que armará la base, con los datos que hay en el formulario. */
function buildPreview(options: InvoiceOptions, values: InvoiceDraftInput): InvoiceDocument {
  const { business } = options
  const decimals = options.currencies.find((c) => c.code === values.currency)?.decimals ?? 2
  const client = options.clients.find((c) => c.id === values.client_id)
  const taxes = options.tax_rates.filter((t) => values.tax_rate_ids.includes(t.id))
  const calc = calculateInvoice(values.items as never, values.invoice_discount, taxes, decimals)
  const zero = (0).toFixed(decimals)
  const amount = (v: string | null | undefined) =>
    v && Number.isFinite(Number(v)) ? Number(v).toFixed(decimals) : zero

  // Igual que save_invoice_draft: si cada línea tiene su período, el de la factura los cubre a todos.
  const starts = values.items.map((l) => l.service_period_start || '').sort()
  const ends = values.items.map((l) => l.service_period_end || '').sort()
  const allDated = values.items.length > 0 && !!starts[0] && !!ends[0]

  return {
    schema: 2,
    number: null,
    contract_number: values.contract_number || null,
    currency: values.currency,
    decimals,
    issue_date: values.issue_date || null,
    due_date: values.due_date || null,
    service_period_start: (allDated ? starts[0] : values.service_period_start) || null,
    service_period_end: (allDated ? ends.at(-1) : values.service_period_end) || null,
    business: {
      name: business.name,
      legal_name: business.legal_name,
      tax_id: business.tax_id,
      address: business.address,
      email: business.email,
      phone: business.phone,
      accent: business.accent,
      payment_instructions: business.payment_instructions,
    },
    client: {
      name: client?.name ?? 'Cliente sin elegir',
      email: client?.email ?? null,
      phone: client?.phone ?? null,
      address: client?.address ?? null,
      tax_id: client?.tax_id ?? null,
      country: client?.country ?? null,
    },
    items: values.items.map((line, i) => {
      const service = options.services.find((s) => s.id === line.service_id)
      return {
        item_type: line.item_type,
        service_name: service?.name ?? null,
        unit: service?.unit ?? null,
        description: line.description || 'Línea sin descripción',
        quantity: line.quantity || '0',
        unit_price: amount(line.unit_price),
        line_discount: amount(line.line_discount),
        line_total: calc.lines[i] ?? zero,
        drive_url: line.drive_url || null,
        notes: line.notes || null,
        end_client_name: client?.end_clients.find((c) => c.id === line.end_client_id)?.name ?? null,
        service_period_start: line.service_period_start || null,
        service_period_end: line.service_period_end || null,
      }
    }),
    taxes: calc.taxes,
    subtotal: calc.subtotal,
    invoice_discount: calc.invoice_discount,
    tax_total: calc.tax_total,
    total: calc.total,
    notes: values.notes || null,
    terms: values.terms || null,
  }
}
