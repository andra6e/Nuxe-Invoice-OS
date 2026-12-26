'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { Package, Pencil, Plus, Search } from 'lucide-react'
import { useRouter } from 'next/navigation'
import * as React from 'react'
import { useForm } from 'react-hook-form'
import { useActionForm, useIdempotencyKey } from '@/components/forms/use-action-form'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter } from '@/components/ui/dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { Field, fieldAria, FormError, Input, NativeSelect, Textarea } from '@/components/ui/field'
import { useToast } from '@/components/ui/toast'
import {
  SERVICE_CATEGORIES,
  SERVICE_CATEGORY_LABEL,
  SERVICE_UNIT_LABEL,
  SERVICE_UNITS,
  type ServiceCategory,
} from '@/lib/catalog'
import { formatMoney } from '@/lib/format'
import { serviceSchema, type ServiceInput } from '@/lib/schemas'
import { cn } from '@/lib/utils'
import { createService, setServiceActive, updateService } from '@/server/actions/services'
import type { Currency, Service, ServiceCatalog } from '@/server/types'

const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')

export function ServicesManager({
  businessId,
  baseCurrency,
  catalog,
  currencies,
}: {
  businessId: string
  baseCurrency: string
  catalog: ServiceCatalog
  currencies: Currency[]
}) {
  const router = useRouter()
  const toast = useToast()
  const [q, setQ] = React.useState('')
  const [category, setCategory] = React.useState<ServiceCategory | ''>('')
  const [showInactive, setShowInactive] = React.useState(false)
  const [editing, setEditing] = React.useState<Service | 'new' | null>(null)
  const [busy, setBusy] = React.useState<string | null>(null)

  const inactiveCount = catalog.items.filter((s) => !s.active).length
  const items = catalog.items.filter(
    (s) =>
      (showInactive || s.active) &&
      (!category || s.category === category) &&
      (!q.trim() || normalize(`${s.name} ${s.description ?? ''}`).includes(normalize(q.trim()))),
  )

  async function toggle(s: Service) {
    setBusy(s.id)
    const r = await setServiceActive(s.id, !s.active)
    setBusy(null)
    if (r.ok) {
      toast.success(r.message ?? 'Listo')
      router.refresh()
    } else toast.error(r.error)
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-2 px-5 pb-3">
        <div className="relative min-w-[200px] flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle"
            aria-hidden
          />
          <Input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar servicio"
            aria-label="Buscar servicio"
            className="pl-9"
          />
        </div>
        <NativeSelect
          aria-label="Categoría"
          value={category}
          onChange={(e) => setCategory(e.target.value as ServiceCategory | '')}
          className="w-auto min-w-[170px]"
        >
          <option value="">Todas las categorías</option>
          {SERVICE_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {SERVICE_CATEGORY_LABEL[c]}
            </option>
          ))}
        </NativeSelect>
        {inactiveCount > 0 && (
          <label className="flex h-9 cursor-pointer items-center gap-2 px-1 text-[13px] text-muted">
            <input
              type="checkbox"
              checked={showInactive}
              onChange={(e) => setShowInactive(e.target.checked)}
              className="size-4 accent-[var(--accent)]"
            />
            Ver inactivos ({inactiveCount})
          </label>
        )}
        {catalog.can_edit && (
          <Button variant="primary" onClick={() => setEditing('new')} className="ml-auto">
            <Plus /> Nuevo servicio
          </Button>
        )}
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={<Package />}
          title={catalog.items.length === 0 ? 'Catálogo vacío' : 'Ningún servicio coincide'}
          description={
            catalog.items.length === 0
              ? 'Agrega los servicios que vende este negocio.'
              : 'Prueba con otro nombre o categoría.'
          }
          className="border-t border-border"
        />
      ) : (
        <div className="overflow-x-auto border-t border-border">
          <table className="w-full text-left text-[13px]">
            <caption className="sr-only">Servicios</caption>
            <thead className="text-xs text-subtle">
              <tr className="border-b border-border">
                <th scope="col" className="px-5 py-2.5 font-medium">
                  Servicio
                </th>
                <th scope="col" className="hidden px-3 py-2.5 font-medium sm:table-cell">
                  Categoría
                </th>
                <th scope="col" className="hidden px-3 py-2.5 font-medium md:table-cell">
                  Unidad
                </th>
                {catalog.prices && (
                  <th scope="col" className="px-3 py-2.5 text-right font-medium">
                    Precio sugerido
                  </th>
                )}
                {catalog.can_edit && (
                  <th scope="col" className="px-5 py-2.5 text-right font-medium">
                    <span className="sr-only">Acciones</span>
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {items.map((s) => (
                <tr key={s.id} className="border-b border-border last:border-0">
                  <td className="px-5 py-3">
                    <span className={cn('font-medium', s.active ? 'text-fg' : 'text-muted')}>{s.name}</span>
                    {s.is_default && (
                      <Badge tone="accent" className="ml-2">
                        Principal
                      </Badge>
                    )}
                    {!s.active && <Badge className="ml-2">Inactivo</Badge>}
                    {s.description && <p className="mt-0.5 line-clamp-2 text-xs text-subtle">{s.description}</p>}
                    <p className="mt-0.5 text-xs text-subtle sm:hidden">
                      {SERVICE_CATEGORY_LABEL[s.category]} · {SERVICE_UNIT_LABEL[s.unit].toLowerCase()}
                    </p>
                  </td>
                  <td className="hidden px-3 py-3 text-muted sm:table-cell">{SERVICE_CATEGORY_LABEL[s.category]}</td>
                  <td className="hidden px-3 py-3 text-muted md:table-cell">{SERVICE_UNIT_LABEL[s.unit]}</td>
                  {catalog.prices && (
                    <td className="num px-3 py-3 text-right whitespace-nowrap">
                      {s.default_price === null || s.default_price === undefined ? (
                        <span className="text-subtle">Sin precio</span>
                      ) : (
                        <span className="text-fg">{formatMoney(s.default_price, s.currency ?? baseCurrency)}</span>
                      )}
                    </td>
                  )}
                  {catalog.can_edit && (
                    <td className="px-5 py-3">
                      <span className="flex items-center justify-end gap-1">
                        <Button
                          size="icon-sm"
                          variant="ghost"
                          aria-label={`Editar ${s.name}`}
                          onClick={() => setEditing(s)}
                        >
                          <Pencil />
                        </Button>
                        <Button size="sm" variant="ghost" loading={busy === s.id} onClick={() => toggle(s)}>
                          {s.active ? 'Desactivar' : 'Activar'}
                        </Button>
                      </span>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {catalog.can_edit && (
        <ServiceDialog
          key={editing === 'new' ? 'new' : (editing?.id ?? 'closed')}
          businessId={businessId}
          baseCurrency={baseCurrency}
          currencies={currencies}
          service={editing === 'new' ? null : editing}
          open={editing !== null}
          onClose={() => setEditing(null)}
          showPrice={catalog.prices}
        />
      )}
    </>
  )
}

function ServiceDialog({
  businessId,
  baseCurrency,
  currencies,
  service,
  open,
  onClose,
  showPrice,
}: {
  businessId: string
  baseCurrency: string
  currencies: Currency[]
  service: Service | null
  open: boolean
  onClose: () => void
  showPrice: boolean
}) {
  const router = useRouter()
  const [idemKey] = useIdempotencyKey()
  const defaults: ServiceInput = service
    ? {
        name: service.name,
        category: service.category,
        unit: service.unit,
        default_price:
          service.default_price === null || service.default_price === undefined
            ? ''
            : Number(service.default_price).toFixed(
                currencies.find((c) => c.code === service.currency)?.decimal_places ?? 2,
              ),
        currency: service.currency ?? baseCurrency,
        description: service.description ?? '',
        active: service.active,
        is_default: service.is_default,
      }
    : {
        name: '',
        category: 'other',
        unit: 'unit',
        default_price: '',
        currency: baseCurrency,
        description: '',
        active: true,
        is_default: false,
      }
  const form = useForm<ServiceInput>({ resolver: zodResolver(serviceSchema) as never, defaultValues: defaults })
  const { onSubmit, pending, formError } = useActionForm(
    form,
    (v) => (service ? updateService(service.id, v, showPrice) : createService(businessId, idemKey, v, showPrice)),
    {
      onSuccess: () => {
        onClose()
        router.refresh()
      },
    },
  )
  const e = form.formState.errors

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        title={service ? `Editar ${service.name}` : 'Nuevo servicio'}
        description="El precio sugerido solo propone un valor: en cada factura se puede cambiar."
      >
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <FormError message={formError} />
          <Field label="Nombre" htmlFor="sv-name" error={e.name?.message}>
            <Input {...fieldAria('sv-name', e.name?.message)} {...form.register('name')} autoComplete="off" autoFocus />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Categoría" htmlFor="sv-category" error={e.category?.message}>
              <NativeSelect {...fieldAria('sv-category', e.category?.message)} {...form.register('category')}>
                {SERVICE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {SERVICE_CATEGORY_LABEL[c]}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label="Unidad" htmlFor="sv-unit" error={e.unit?.message}>
              <NativeSelect {...fieldAria('sv-unit', e.unit?.message)} {...form.register('unit')}>
                {SERVICE_UNITS.map((u) => (
                  <option key={u} value={u}>
                    {SERVICE_UNIT_LABEL[u]}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            {showPrice && (
              <>
                <Field
                  label="Precio sugerido"
                  htmlFor="sv-price"
                  hint="Opcional. Con punto decimal"
                  error={e.default_price?.message}
                >
                  <Input
                    {...fieldAria('sv-price', e.default_price?.message, true)}
                    {...form.register('default_price')}
                    inputMode="decimal"
                    placeholder="0.00"
                    className="num"
                  />
                </Field>
                <Field label="Moneda" htmlFor="sv-currency" error={e.currency?.message}>
                  <NativeSelect {...fieldAria('sv-currency', e.currency?.message)} {...form.register('currency')}>
                    {currencies.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.code} · {c.name}
                      </option>
                    ))}
                  </NativeSelect>
                </Field>
              </>
            )}
          </div>
          <Field label="Descripción" htmlFor="sv-desc" error={e.description?.message}>
            <Textarea {...fieldAria('sv-desc', e.description?.message)} {...form.register('description')} rows={3} />
          </Field>
          <label className="flex cursor-pointer items-center gap-2 text-[13px] text-fg">
            <input type="checkbox" {...form.register('active')} className="size-4 accent-[var(--accent)]" />
            Activo (se ofrece al crear facturas)
          </label>
          <label className="flex cursor-pointer items-center gap-2 text-[13px] text-fg">
            <input type="checkbox" {...form.register('is_default')} className="size-4 accent-[var(--accent)]" />
            Principal (cuenta las líneas sin servicio)
          </label>
          <DialogFooter>
            <Button type="submit" variant="primary" loading={pending}>
              {service ? 'Guardar cambios' : 'Crear servicio'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
