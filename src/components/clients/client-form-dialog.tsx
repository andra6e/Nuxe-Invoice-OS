'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { AlertTriangle, Pencil, Plus } from 'lucide-react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import * as React from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { useActionForm, useIdempotencyKey } from '@/components/forms/use-action-form'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogTrigger } from '@/components/ui/dialog'
import { Field, fieldAria, FormError, Input, NativeSelect, Textarea } from '@/components/ui/field'
import {
  CLIENT_STATUS_LABEL,
  CLIENT_STATUSES,
  CLIENT_TYPE_LABEL,
  CLIENT_TYPES,
  COUNTRY_CODES,
  countryName,
} from '@/lib/catalog'
import { clientUpdateSchema, type ClientUpdateInput } from '@/lib/schemas'
import { cn } from '@/lib/utils'
import { createClientRecord, searchClients, updateClientRecord, type ClientMatch } from '@/server/actions/clients'
import type { ClientDetail } from '@/server/types'

export type BusinessOption = { id: string; name: string; accent: string }

type Props = {
  orgId: string
  /** Negocios donde el usuario puede crear o editar clientes. */
  writable: BusinessOption[]
  /** Negocio preseleccionado en el alta (el del selector de alcance). */
  defaultBusinessId?: string | null
  /** Con cliente: edición. Sin cliente: alta. */
  client?: ClientDetail
}

const empty = (businessIds: string[]): ClientUpdateInput => ({
  name: '',
  client_type: 'company',
  email: '',
  phone: '',
  country: '',
  address: '',
  tax_id: '',
  notes: '',
  business_ids: businessIds,
  status: 'active',
})

function fromClient(c: ClientDetail): ClientUpdateInput {
  return {
    name: c.name,
    client_type: c.client_type,
    email: c.email ?? '',
    phone: c.phone ?? '',
    country: c.country ?? '',
    address: c.address ?? '',
    tax_id: c.tax_id ?? '',
    notes: c.notes ?? '',
    business_ids: c.businesses.map((b) => b.id),
    status: c.status,
  }
}

export function ClientFormDialog({ orgId, writable, defaultBusinessId, client }: Props) {
  const router = useRouter()
  const params = useSearchParams()
  const editing = !!client
  const initialBusinesses = React.useMemo(() => {
    if (defaultBusinessId && writable.some((b) => b.id === defaultBusinessId)) return [defaultBusinessId]
    return writable.length === 1 ? [writable[0]!.id] : []
  }, [defaultBusinessId, writable])

  const [open, setOpen] = React.useState(!editing && params.get('nuevo') === '1')
  const [idemKey, renewKey] = useIdempotencyKey()
  const defaults = client ? fromClient(client) : empty(initialBusinesses)
  const form = useForm<ClientUpdateInput>({
    resolver: zodResolver(clientUpdateSchema) as never,
    defaultValues: defaults,
  })
  const { onSubmit, pending, formError, setFormError } = useActionForm(
    form,
    (v) => {
      if (client) return updateClientRecord(client.id, v)
      // El alta no lleva estado: clientSchema descarta el campo.
      return createClientRecord(orgId, idemKey, v)
    },
    {
      onSuccess: (saved) => {
        setOpen(false)
        if (client) {
          router.refresh()
        } else {
          form.reset(empty(initialBusinesses))
          renewKey()
          router.push(`/clients/${saved.id}`)
        }
      },
    },
  )
  const e = form.formState.errors

  // Aviso de posibles duplicados mientras se escribe el nombre (el índice único de la base es la garantía).
  const name = useWatch({ control: form.control, name: 'name' })
  const similar = useSimilarClients(orgId, open && !editing ? name : '')
  const clientType = useWatch({ control: form.control, name: 'client_type' })

  // Negocios ya vinculados que el usuario no controla: se muestran fijos.
  const lockedLinks = (client?.businesses ?? []).filter((b) => !writable.some((w) => w.id === b.id))

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o)
        if (o && client) form.reset(fromClient(client))
        if (!o) {
          setFormError(null)
          if (params.get('nuevo')) router.replace('/clients')
        }
      }}
    >
      <DialogTrigger asChild>
        {editing ? (
          <Button variant="secondary">
            <Pencil /> Editar
          </Button>
        ) : (
          <Button variant="primary">
            <Plus /> Nuevo cliente
          </Button>
        )}
      </DialogTrigger>
      <DialogContent
        title={client ? `Editar ${client.name}` : 'Nuevo cliente'}
        description={
          editing
            ? 'Los cambios quedan en el historial de auditoría.'
            : 'Una sola ficha por cliente, aunque trabaje con varios negocios.'
        }
      >
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <FormError message={formError} />
          <Field label="Nombre" htmlFor="cl-name" error={e.name?.message}>
            <Input
              {...fieldAria('cl-name', e.name?.message)}
              {...form.register('name')}
              placeholder="Nombre comercial o de la persona"
              autoComplete="off"
              autoFocus={!editing}
            />
          </Field>
          {similar.length > 0 && (
            <div
              role="status"
              className="flex gap-2.5 rounded-[10px] border border-expense/30 bg-expense-soft px-3 py-2 text-[13px]"
            >
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-expense" aria-hidden />
              <div className="min-w-0">
                <p className="text-fg">Ya hay clientes con un nombre parecido:</p>
                <ul className="mt-1 space-y-0.5">
                  {similar.map((s) => (
                    <li key={s.id} className="truncate">
                      <Link
                        href={`/clients/${s.id}`}
                        className="text-accent underline-offset-2 hover:underline"
                        onClick={() => setOpen(false)}
                      >
                        {s.name}
                      </Link>{' '}
                      <span className="text-muted">
                        · {CLIENT_TYPE_LABEL[s.client_type as keyof typeof CLIENT_TYPE_LABEL] ?? s.client_type}
                        {s.status === 'archived' && ' · archivado'}
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="mt-1 text-xs text-muted">
                  Si es el mismo, ábrelo y vincúlalo a otro negocio en lugar de crear uno nuevo.
                </p>
              </div>
            </div>
          )}

          <fieldset>
            <legend className="mb-1.5 text-xs font-medium text-muted">Tipo</legend>
            <Controller
              control={form.control}
              name="client_type"
              render={({ field }) => (
                <div role="radiogroup" aria-label="Tipo de cliente" className="grid grid-cols-3 gap-2">
                  {CLIENT_TYPES.map((t) => (
                    <button
                      key={t}
                      type="button"
                      role="radio"
                      aria-checked={field.value === t}
                      onClick={() => field.onChange(t)}
                      className={cn(
                        'h-9 rounded-[10px] border text-[13px] font-medium transition-colors',
                        field.value === t
                          ? 'border-accent/50 bg-accent-soft text-fg'
                          : 'border-border text-muted hover:bg-surface-2 hover:text-fg',
                      )}
                    >
                      {CLIENT_TYPE_LABEL[t]}
                    </button>
                  ))}
                </div>
              )}
            />
            {clientType === 'agency' && (
              <p className="mt-1.5 text-xs text-subtle">
                A una agencia se le factura en nombre de sus clientes finales; los vinculas desde su ficha.
              </p>
            )}
          </fieldset>

          <fieldset>
            <legend className="mb-1.5 text-xs font-medium text-muted">Negocios que trabajan con este cliente</legend>
            <Controller
              control={form.control}
              name="business_ids"
              render={({ field }) => (
                <div className="flex flex-wrap gap-2">
                  {writable.map((b) => {
                    const checked = field.value.includes(b.id)
                    return (
                      <label
                        key={b.id}
                        className={cn(
                          'flex cursor-pointer items-center gap-2 rounded-[10px] border px-3 py-1.5 text-[13px] transition-colors',
                          checked ? 'border-accent/50 bg-accent-soft text-fg' : 'border-border text-muted',
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            field.onChange(checked ? field.value.filter((x) => x !== b.id) : [...field.value, b.id])
                          }
                          className="size-4 accent-[var(--accent)]"
                        />
                        <span aria-hidden className="size-2 rounded-full" style={{ background: b.accent }} />
                        {b.name}
                      </label>
                    )
                  })}
                  {lockedLinks.map((b) => (
                    <span
                      key={b.id}
                      title="Otro usuario gestiona este vínculo"
                      className="flex items-center gap-2 rounded-[10px] border border-border px-3 py-1.5 text-[13px] text-subtle"
                    >
                      <span aria-hidden className="size-2 rounded-full" style={{ background: b.accent }} />
                      {b.name}
                    </span>
                  ))}
                </div>
              )}
            />
            {e.business_ids?.message && (
              <p role="alert" className="mt-1.5 text-xs text-danger">
                {e.business_ids.message}
              </p>
            )}
          </fieldset>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Correo" htmlFor="cl-email" error={e.email?.message}>
              <Input
                {...fieldAria('cl-email', e.email?.message)}
                {...form.register('email')}
                type="email"
                inputMode="email"
                autoComplete="off"
              />
            </Field>
            <Field label="Teléfono" htmlFor="cl-phone" error={e.phone?.message}>
              <Input
                {...fieldAria('cl-phone', e.phone?.message)}
                {...form.register('phone')}
                type="tel"
                autoComplete="off"
              />
            </Field>
            <Field label="País" htmlFor="cl-country" error={e.country?.message}>
              <NativeSelect {...fieldAria('cl-country', e.country?.message)} {...form.register('country')}>
                <option value="">Sin indicar</option>
                {COUNTRY_CODES.map((c) => (
                  <option key={c} value={c}>
                    {countryName(c)}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field
              label="Identificador fiscal"
              htmlFor="cl-tax"
              hint="RTN, NIT, EIN… opcional"
              error={e.tax_id?.message}
            >
              <Input
                {...fieldAria('cl-tax', e.tax_id?.message, true)}
                {...form.register('tax_id')}
                autoComplete="off"
              />
            </Field>
          </div>
          <Field label="Dirección" htmlFor="cl-address" error={e.address?.message}>
            <Input {...fieldAria('cl-address', e.address?.message)} {...form.register('address')} />
          </Field>
          <Field
            label="Notas internas"
            htmlFor="cl-notes"
            hint="Solo las ve el equipo de finanzas"
            error={e.notes?.message}
          >
            <Textarea {...fieldAria('cl-notes', e.notes?.message, true)} {...form.register('notes')} rows={3} />
          </Field>
          {editing && (
            <Field label="Estado" htmlFor="cl-status" hint="Un cliente archivado no aparece en la lista por defecto">
              <NativeSelect {...fieldAria('cl-status', undefined, true)} {...form.register('status')}>
                {CLIENT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {CLIENT_STATUS_LABEL[s]}
                  </option>
                ))}
              </NativeSelect>
            </Field>
          )}
          <DialogFooter>
            <Button type="submit" variant="primary" loading={pending}>
              {editing ? 'Guardar cambios' : 'Crear cliente'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

/** Clientes visibles con un nombre parecido, con espera de 350 ms entre pulsaciones. */
function useSimilarClients(orgId: string, name: string) {
  const [matches, setMatches] = React.useState<ClientMatch[]>([])
  const query = name.trim()
  React.useEffect(() => {
    if (query.length < 3) return
    let cancelled = false
    const t = setTimeout(async () => {
      const found = await searchClients(orgId, query)
      if (!cancelled) setMatches(found)
    }, 350)
    return () => {
      cancelled = true
      clearTimeout(t)
    }
  }, [orgId, query])
  return query.length < 3 ? [] : matches
}
