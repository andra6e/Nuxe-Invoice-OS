'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { Link2, Network, Plus, Search } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import * as React from 'react'
import { Controller, useForm } from 'react-hook-form'
import { useActionForm, useIdempotencyKey } from '@/components/forms/use-action-form'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogTrigger } from '@/components/ui/dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { Field, fieldAria, FormError, Input, NativeSelect } from '@/components/ui/field'
import { Panel, PanelHeader } from '@/components/ui/panel'
import { Segmented } from '@/components/ui/segmented'
import { useToast } from '@/components/ui/toast'
import { CLIENT_TYPE_LABEL, COUNTRY_CODES, countryName } from '@/lib/catalog'
import { endClientSchema, type EndClientInput } from '@/lib/schemas'
import { cn } from '@/lib/utils'
import {
  createEndClient,
  linkEndClient,
  searchClients,
  setEndClientLinkStatus,
  type ClientMatch,
} from '@/server/actions/clients'
import type { ClientDetail } from '@/server/types'

/** Clientes finales de una agencia: una sola ficha por cliente final, aunque trabaje con varias agencias. */
export function AgencyLinks({ orgId, agency }: { orgId: string; agency: ClientDetail }) {
  const router = useRouter()
  const toast = useToast()
  const [busy, setBusy] = React.useState<string | null>(null)
  const active = agency.end_clients.filter((e) => e.link_status === 'active')
  const inactive = agency.end_clients.filter((e) => e.link_status === 'inactive')

  async function toggle(endClientId: string, status: 'active' | 'inactive') {
    setBusy(endClientId)
    const r = await setEndClientLinkStatus(agency.id, endClientId, status)
    setBusy(null)
    if (r.ok) {
      toast.success(r.message ?? 'Listo')
      router.refresh()
    } else toast.error(r.error)
  }

  return (
    <Panel>
      <PanelHeader
        icon={<Network />}
        title="Clientes finales"
        description="Las facturas se emiten a la agencia; cada línea puede indicar para qué cliente final es."
        actions={agency.can_edit && <LinkEndClientDialog orgId={orgId} agency={agency} />}
      />
      {agency.end_clients.length === 0 ? (
        <EmptyState
          icon={<Network />}
          title="Sin clientes finales"
          description={
            agency.can_edit
              ? 'Vincula un cliente que ya exista o crea uno nuevo sin salir de aquí.'
              : 'Esta agencia todavía no tiene clientes finales vinculados.'
          }
          className="border-t border-border"
        />
      ) : (
        <ul className="border-t border-border">
          {[...active, ...inactive].map((e) => (
            <li
              key={e.id}
              className="flex items-center gap-3 border-b border-border px-5 py-3 text-[13px] last:border-0"
            >
              <span className="min-w-0 flex-1">
                <Link
                  href={`/clients/${e.id}`}
                  className={cn(
                    'block truncate font-medium hover:underline',
                    e.link_status === 'inactive' ? 'text-muted' : 'text-fg',
                  )}
                >
                  {e.name}
                </Link>
                <span className="text-xs text-subtle">
                  {e.client_type ? CLIENT_TYPE_LABEL[e.client_type] : ''}
                  {e.client_status === 'archived' && ' · archivado'}
                </span>
              </span>
              {e.link_status === 'inactive' && <Badge>Vínculo inactivo</Badge>}
              {agency.can_edit && (
                <Button
                  size="sm"
                  variant="ghost"
                  loading={busy === e.id}
                  onClick={() => toggle(e.id, e.link_status === 'active' ? 'inactive' : 'active')}
                >
                  {e.link_status === 'active' ? 'Desactivar' : 'Reactivar'}
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}

const newDefaults: EndClientInput = {
  name: '',
  client_type: 'company',
  email: '',
  phone: '',
  country: '',
  address: '',
  tax_id: '',
  notes: '',
}

function LinkEndClientDialog({ orgId, agency }: { orgId: string; agency: ClientDetail }) {
  const router = useRouter()
  const toast = useToast()
  const [open, setOpen] = React.useState(false)
  const [mode, setMode] = React.useState<'existing' | 'new'>('existing')
  const [q, setQ] = React.useState('')
  const [results, setResults] = React.useState<ClientMatch[]>([])
  const [searching, setSearching] = React.useState(false)
  const [linking, setLinking] = React.useState<string | null>(null)
  const [linkError, setLinkError] = React.useState<string | null>(null)
  const [idemKey, renewKey] = useIdempotencyKey()
  const linked = new Set(agency.end_clients.filter((e) => e.link_status === 'active').map((e) => e.id))

  const form = useForm<EndClientInput>({ resolver: zodResolver(endClientSchema) as never, defaultValues: newDefaults })
  const { onSubmit, pending, formError, setFormError } = useActionForm(
    form,
    (v) => createEndClient(agency.id, idemKey, v),
    {
      onSuccess: () => {
        setOpen(false)
        form.reset(newDefaults)
        renewKey()
        router.refresh()
      },
    },
  )
  const e = form.formState.errors

  const query = q.trim()
  React.useEffect(() => {
    if (mode !== 'existing' || query.length < 2) return
    let cancelled = false
    const t = setTimeout(async () => {
      setSearching(true)
      const found = await searchClients(orgId, query, { excludeAgencies: true })
      if (!cancelled) {
        setResults(found)
        setSearching(false)
      }
    }, 300)
    return () => {
      cancelled = true
      clearTimeout(t)
    }
  }, [orgId, query, mode])

  async function link(id: string) {
    setLinking(id)
    setLinkError(null)
    const r = await linkEndClient(agency.id, id)
    setLinking(null)
    if (r.ok) {
      toast.success(r.message ?? 'Listo')
      setOpen(false)
      setQ('')
      router.refresh()
    } else setLinkError(r.error)
  }

  const shown = query.length < 2 ? [] : results

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o)
        if (!o) {
          setFormError(null)
          setLinkError(null)
        }
      }}
    >
      <DialogTrigger asChild>
        <Button variant="secondary">
          <Plus /> Vincular
        </Button>
      </DialogTrigger>
      <DialogContent
        title="Vincular cliente final"
        description={`Queda en los negocios de ${agency.name} donde puedes editar clientes.`}
      >
        <Segmented
          label="Cliente existente o nuevo"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'existing', label: 'Ya existe' },
            { value: 'new', label: 'Crear nuevo' },
          ]}
          className="mb-4"
        />
        {mode === 'existing' ? (
          <div className="space-y-3">
            <FormError message={linkError} />
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle"
                aria-hidden
              />
              <Input
                type="search"
                value={q}
                onChange={(ev) => setQ(ev.target.value)}
                placeholder="Escribe al menos 2 letras del nombre"
                aria-label="Buscar cliente"
                className="pl-9"
                autoFocus
              />
            </div>
            {query.length >= 2 && !searching && shown.length === 0 && (
              <p className="text-[13px] text-muted">
                No hay clientes con ese nombre.{' '}
                <button type="button" className="text-accent hover:underline" onClick={() => setMode('new')}>
                  Crear «{query}»
                </button>
              </p>
            )}
            <ul className="space-y-1" aria-live="polite">
              {shown.map((c) => {
                const already = linked.has(c.id)
                return (
                  <li key={c.id} className="flex items-center gap-3 rounded-[10px] border border-border px-3 py-2">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-medium text-fg">{c.name}</span>
                      <span className="text-xs text-subtle">
                        {CLIENT_TYPE_LABEL[c.client_type as keyof typeof CLIENT_TYPE_LABEL] ?? c.client_type}
                        {c.status === 'archived' && ' · archivado'}
                      </span>
                    </span>
                    {already ? (
                      <Badge tone="accent">Vinculado</Badge>
                    ) : (
                      <Button size="sm" variant="secondary" loading={linking === c.id} onClick={() => link(c.id)}>
                        <Link2 /> Vincular
                      </Button>
                    )}
                  </li>
                )
              })}
            </ul>
          </div>
        ) : (
          <form
            onSubmit={onSubmit}
            noValidate
            className="space-y-4"
            onFocus={() => {
              if (!form.getValues('name') && query) form.setValue('name', query)
            }}
          >
            <FormError message={formError} />
            <Field label="Nombre" htmlFor="ec-name" error={e.name?.message}>
              <Input {...fieldAria('ec-name', e.name?.message)} {...form.register('name')} autoComplete="off" />
            </Field>
            <Controller
              control={form.control}
              name="client_type"
              render={({ field }) => (
                <Field label="Tipo" htmlFor="ec-type">
                  <NativeSelect id="ec-type" value={field.value} onChange={(ev) => field.onChange(ev.target.value)}>
                    <option value="company">Empresa</option>
                    <option value="person">Persona</option>
                  </NativeSelect>
                </Field>
              )}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Correo" htmlFor="ec-email" error={e.email?.message}>
                <Input
                  {...fieldAria('ec-email', e.email?.message)}
                  {...form.register('email')}
                  type="email"
                  autoComplete="off"
                />
              </Field>
              <Field label="País" htmlFor="ec-country" error={e.country?.message}>
                <NativeSelect {...fieldAria('ec-country', e.country?.message)} {...form.register('country')}>
                  <option value="">Sin indicar</option>
                  {COUNTRY_CODES.map((c) => (
                    <option key={c} value={c}>
                      {countryName(c)}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
            </div>
            <DialogFooter>
              <Button type="submit" variant="primary" loading={pending}>
                Crear y vincular
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
