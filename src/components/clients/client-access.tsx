'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { KeyRound, UserPlus } from 'lucide-react'
import * as React from 'react'
import { useForm } from 'react-hook-form'
import { useActionForm } from '@/components/forms/use-action-form'
import { InviteLink, type CreatedInvite } from '@/components/settings/invite-link'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogTrigger } from '@/components/ui/dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { Field, fieldAria, FormError, Input, NativeSelect } from '@/components/ui/field'
import { Panel, PanelHeader } from '@/components/ui/panel'
import { useToast } from '@/components/ui/toast'
import type { ActionResult } from '@/lib/action'
import { formatDateTime } from '@/lib/format'
import { clientInviteSchema, type ClientInviteInput } from '@/lib/schemas'
import { inviteClientUser, revokeInvitation, setClientAccess } from '@/server/actions/members'
import type { ClientAccess, ClientDetail } from '@/server/types'

/** Personas que entran al portal a ver las facturas de este cliente. Solo lo administra el propietario. */
export function ClientAccessPanel({
  client,
  access,
  timezone,
}: {
  client: ClientDetail
  access: ClientAccess
  timezone: string
}) {
  const toast = useToast()
  const [busy, setBusy] = React.useState<string | null>(null)

  async function run(key: string, action: () => Promise<ActionResult>) {
    setBusy(key)
    const r = await action()
    setBusy(null)
    if (r.ok) toast.success(r.message ?? 'Listo')
    else toast.error(r.error)
  }

  const empty = access.users.length === 0 && access.invitations.length === 0
  return (
    <Panel>
      <PanelHeader
        icon={<KeyRound />}
        title="Acceso al portal"
        description={
          client.client_type === 'agency'
            ? 'Ven solo las facturas emitidas a esta agencia, no las de sus clientes finales.'
            : 'Ven solo las facturas emitidas a este cliente, sus pagos y su saldo.'
        }
        actions={client.status !== 'archived' && <InviteClientDialog client={client} timezone={timezone} />}
      />
      {empty ? (
        <EmptyState
          icon={<KeyRound />}
          title="Nadie tiene acceso"
          description="Invita a la persona que recibe tus facturas para que las consulte cuando quiera."
          className="border-t border-border"
        />
      ) : (
        <ul className="divide-y divide-border border-t border-border">
          {access.users.map((u) => (
            <li key={u.user_id} className="flex flex-wrap items-center gap-3 px-5 py-3">
              <div className="min-w-0 flex-1 basis-40">
                <p className="truncate text-[13px] font-medium text-fg">{u.full_name || u.email}</p>
                <p className="truncate text-xs text-muted">
                  {u.full_name ? `${u.email} · ` : ''}desde {formatDateTime(u.since, timezone)}
                </p>
              </div>
              <Badge tone={u.status === 'active' ? 'success' : 'muted'}>
                {u.status === 'active' ? 'Con acceso' : 'Sin acceso'}
              </Badge>
              <Button
                size="sm"
                variant="ghost"
                loading={busy === u.user_id}
                aria-label={`${u.status === 'active' ? 'Quitar' : 'Devolver'} el acceso a ${u.email}`}
                onClick={() =>
                  run(u.user_id, () =>
                    setClientAccess(client.id, u.user_id, u.status === 'active' ? 'revoked' : 'active'),
                  )
                }
              >
                {u.status === 'active' ? 'Quitar' : 'Devolver'}
              </Button>
            </li>
          ))}
          {access.invitations.map((i) => (
            <li key={i.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
              <div className="min-w-0 flex-1 basis-40">
                <p className="truncate text-[13px] font-medium text-fg">{i.email}</p>
                <p className="truncate text-xs text-muted">Caduca: {formatDateTime(i.expires_at, timezone)}</p>
              </div>
              <Badge tone="accent">Invitación pendiente</Badge>
              <Button
                size="sm"
                variant="ghost"
                loading={busy === i.id}
                aria-label={`Revocar la invitación de ${i.email}`}
                onClick={() => run(i.id, () => revokeInvitation(i.id))}
              >
                Revocar
              </Button>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}

function InviteClientDialog({ client, timezone }: { client: ClientDetail; timezone: string }) {
  const [open, setOpen] = React.useState(false)
  const [created, setCreated] = React.useState<CreatedInvite | null>(null)
  const defaults: ClientInviteInput = { email: '', expires_in_hours: '168' }
  const form = useForm<ClientInviteInput>({
    resolver: zodResolver(clientInviteSchema) as never,
    defaultValues: defaults,
  })
  const { onSubmit, pending, formError, setFormError } = useActionForm(form, (v) => inviteClientUser(client.id, v), {
    onSuccess: (d) => setCreated(d),
  })
  const e = form.formState.errors

  function change(o: boolean) {
    setOpen(o)
    if (o) {
      // Se propone el correo de la ficha, que pudo cambiar desde la última vez.
      form.reset({ ...defaults, email: client.email ?? '' })
      return
    }
    setCreated(null)
    setFormError(null)
  }

  return (
    <Dialog open={open} onOpenChange={change}>
      <DialogTrigger asChild>
        <Button size="sm">
          <UserPlus /> Invitar
        </Button>
      </DialogTrigger>
      <DialogContent
        title={created ? 'Invitación creada' : 'Dar acceso al portal'}
        description={
          created
            ? undefined
            : `Podrá ver y descargar las facturas de ${client.name}, su saldo y sus pagos. No puede cambiar nada.`
        }
      >
        {created ? (
          <InviteLink created={created} timezone={timezone} onDone={() => change(false)} />
        ) : (
          <form onSubmit={onSubmit} noValidate className="space-y-4">
            <FormError message={formError} />
            <Field label="Correo" htmlFor="ca-email" error={e.email?.message}>
              <Input
                {...fieldAria('ca-email', e.email?.message)}
                {...form.register('email')}
                type="email"
                autoComplete="off"
                autoFocus
              />
            </Field>
            <Field label="El enlace caduca en" htmlFor="ca-exp">
              <NativeSelect id="ca-exp" {...form.register('expires_in_hours')}>
                <option value="24">24 horas</option>
                <option value="72">3 días</option>
                <option value="168">7 días</option>
                <option value="336">14 días</option>
              </NativeSelect>
            </Field>
            <DialogFooter>
              <Button type="submit" variant="primary" loading={pending}>
                Crear invitación
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
