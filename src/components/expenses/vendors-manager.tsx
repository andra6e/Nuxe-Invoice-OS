'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { Pencil, Plus, Store } from 'lucide-react'
import { useRouter } from 'next/navigation'
import * as React from 'react'
import { useForm } from 'react-hook-form'
import { useActionForm } from '@/components/forms/use-action-form'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter } from '@/components/ui/dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { Field, fieldAria, FormError, Input, NativeSelect, Textarea } from '@/components/ui/field'
import { Panel, PanelHeader } from '@/components/ui/panel'
import { vendorSchema, type VendorInput } from '@/lib/schemas'
import { saveVendor } from '@/server/actions/expenses'
import type { Vendor } from '@/server/types'

type BusinessOption = { id: string; name: string; accent: string; canWrite: boolean }

export function VendorsManager({ vendors, businesses }: { vendors: Vendor[]; businesses: BusinessOption[] }) {
  const [editing, setEditing] = React.useState<Vendor | 'new' | null>(null)
  const [q, setQ] = React.useState('')
  const writable = businesses.filter((b) => b.canWrite)
  const byId = new Map(businesses.map((b) => [b.id, b]))
  const needle = q.trim().toLowerCase()
  const shown = needle
    ? vendors.filter((v) => [v.name, v.tax_id, v.email].some((x) => x?.toLowerCase().includes(needle)))
    : vendors

  return (
    <Panel>
      <PanelHeader
        icon={<Store />}
        title="Proveedores"
        description="A quién le pagas: freelancers, plataformas, servicios. Cada negocio tiene los suyos."
        actions={
          writable.length > 0 && (
            <Button variant="primary" onClick={() => setEditing('new')}>
              <Plus /> Proveedor
            </Button>
          )
        }
      />
      {vendors.length > 0 && (
        <div className="px-5 pb-3">
          <Input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar por nombre, RTN o correo"
            aria-label="Buscar proveedores"
            maxLength={100}
          />
        </div>
      )}
      {shown.length === 0 ? (
        <EmptyState
          icon={<Store />}
          title={vendors.length === 0 ? 'Sin proveedores todavía' : 'Ningún proveedor coincide'}
          description={vendors.length === 0 ? 'Agrégalos aquí o al registrar un gasto.' : 'Prueba con otra búsqueda.'}
          className="border-t border-border"
        />
      ) : (
        <ul className="border-t border-border">
          {shown.map((v) => {
            const b = byId.get(v.business_id)
            return (
              <li
                key={v.id}
                className="flex items-center gap-3 border-b border-border px-5 py-3 text-[13px] last:border-0"
              >
                <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ background: b?.accent }} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-fg">
                    {v.name}
                    <span className="sr-only"> · {b?.name}</span>
                  </p>
                  <p className="truncate text-xs text-muted">
                    {[v.tax_id && `RTN ${v.tax_id}`, v.email, v.phone].filter(Boolean).join(' · ') ||
                      'Sin datos de contacto'}
                  </p>
                </div>
                {!v.active && <Badge>Inactivo</Badge>}
                {b?.canWrite && (
                  <Button size="icon-sm" variant="ghost" aria-label={`Editar ${v.name}`} onClick={() => setEditing(v)}>
                    <Pencil />
                  </Button>
                )}
              </li>
            )
          })}
        </ul>
      )}
      {editing && (
        <VendorDialog
          vendor={editing === 'new' ? null : editing}
          businesses={writable}
          onClose={() => setEditing(null)}
        />
      )}
    </Panel>
  )
}

function VendorDialog({
  vendor,
  businesses,
  onClose,
}: {
  vendor: Vendor | null
  businesses: BusinessOption[]
  onClose: () => void
}) {
  const router = useRouter()
  const [businessId, setBusinessId] = React.useState(vendor?.business_id ?? businesses[0]?.id ?? '')
  const form = useForm<VendorInput>({
    resolver: zodResolver(vendorSchema) as never,
    defaultValues: {
      name: vendor?.name ?? '',
      tax_id: vendor?.tax_id ?? '',
      email: vendor?.email ?? '',
      phone: vendor?.phone ?? '',
      notes: vendor?.notes ?? '',
      active: vendor?.active ?? true,
    },
  })
  const { onSubmit, pending, formError } = useActionForm(form, (v) => saveVendor(businessId, vendor?.id ?? null, v), {
    onSuccess: () => {
      onClose()
      router.refresh()
    },
  })
  const e = form.formState.errors
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent title={vendor ? `Editar ${vendor.name}` : 'Nuevo proveedor'}>
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <FormError message={formError} />
          {!vendor && businesses.length > 1 && (
            <Field label="Negocio" htmlFor="vendor-business">
              <NativeSelect id="vendor-business" value={businessId} onChange={(ev) => setBusinessId(ev.target.value)}>
                {businesses.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </NativeSelect>
            </Field>
          )}
          <Field label="Nombre" htmlFor="vendor-name" error={e.name?.message}>
            <Input {...fieldAria('vendor-name', e.name?.message)} {...form.register('name')} autoFocus />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="RTN" htmlFor="vendor-tax" error={e.tax_id?.message}>
              <Input {...fieldAria('vendor-tax', e.tax_id?.message)} {...form.register('tax_id')} />
            </Field>
            <Field label="Teléfono" htmlFor="vendor-phone" error={e.phone?.message}>
              <Input {...fieldAria('vendor-phone', e.phone?.message)} {...form.register('phone')} type="tel" />
            </Field>
          </div>
          <Field label="Correo" htmlFor="vendor-email" error={e.email?.message}>
            <Input {...fieldAria('vendor-email', e.email?.message)} {...form.register('email')} type="email" />
          </Field>
          <Field label="Notas" htmlFor="vendor-notes" error={e.notes?.message}>
            <Textarea {...fieldAria('vendor-notes', e.notes?.message)} {...form.register('notes')} rows={2} />
          </Field>
          <label className="flex cursor-pointer items-center gap-2 text-[13px] text-fg">
            <input type="checkbox" {...form.register('active')} className="size-4 accent-[var(--accent)]" />
            Activo (se puede elegir en gastos nuevos)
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
