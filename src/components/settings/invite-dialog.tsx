'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { UserPlus } from 'lucide-react'
import * as React from 'react'
import { Controller, useForm } from 'react-hook-form'
import { useActionForm } from '@/components/forms/use-action-form'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogTrigger } from '@/components/ui/dialog'
import { Field, fieldAria, FormError, Input, NativeSelect } from '@/components/ui/field'
import { ROLE_HINT, ROLE_LABEL } from '@/lib/permissions'
import { inviteSchema, type InviteInput } from '@/lib/schemas'
import { cn } from '@/lib/utils'
import { createInvitation } from '@/server/actions/members'
import { InviteLink, type CreatedInvite } from './invite-link'

export function InviteDialog({
  orgId,
  businesses,
  timezone,
}: {
  orgId: string
  businesses: { id: string; name: string }[]
  timezone: string
}) {
  const [open, setOpen] = React.useState(false)
  const [created, setCreated] = React.useState<CreatedInvite | null>(null)
  const defaults: InviteInput = {
    email: '',
    role: 'finance_manager',
    business_ids: businesses.length === 1 ? [businesses[0]!.id] : [],
    expires_in_hours: '72',
  }
  const form = useForm<InviteInput>({ resolver: zodResolver(inviteSchema) as never, defaultValues: defaults })
  const { onSubmit, pending, formError, setFormError } = useActionForm(form, (v) => createInvitation(orgId, v), {
    onSuccess: (d) => setCreated(d),
  })
  const e = form.formState.errors

  function close(o: boolean) {
    setOpen(o)
    if (!o) {
      // El enlace no se puede recuperar después: se descarta al cerrar.
      setCreated(null)
      setFormError(null)
      form.reset(defaults)
    }
  }

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogTrigger asChild>
        <Button variant="primary" disabled={businesses.length === 0}>
          <UserPlus /> Invitar
        </Button>
      </DialogTrigger>
      <DialogContent
        title={created ? 'Invitación creada' : 'Invitar a alguien'}
        description={
          created ? undefined : 'Recibirá un enlace para crear su cuenta y entrar solo a los negocios que elijas.'
        }
      >
        {created ? (
          <InviteLink created={created} timezone={timezone} onDone={() => close(false)} />
        ) : (
          <form onSubmit={onSubmit} noValidate className="space-y-4">
            <FormError message={formError} />
            <Field label="Correo" htmlFor="inv-email" error={e.email?.message}>
              <Input
                {...fieldAria('inv-email', e.email?.message)}
                {...form.register('email')}
                type="email"
                autoComplete="off"
                autoFocus
              />
            </Field>

            <fieldset>
              <legend className="mb-1.5 text-xs font-medium text-muted">Rol</legend>
              <Controller
                control={form.control}
                name="role"
                render={({ field }) => (
                  <div className="grid gap-2 sm:grid-cols-2" role="radiogroup">
                    {(['finance_manager', 'team_member'] as const).map((r) => (
                      <button
                        key={r}
                        type="button"
                        role="radio"
                        aria-checked={field.value === r}
                        onClick={() => field.onChange(r)}
                        className={cn(
                          'rounded-xl border px-3.5 py-2.5 text-left transition-colors',
                          field.value === r ? 'border-accent/50 bg-accent-soft' : 'border-border hover:bg-surface-2',
                        )}
                      >
                        <span className="block text-[13px] font-medium text-fg">{ROLE_LABEL[r]}</span>
                        <span className="block text-xs text-muted">{ROLE_HINT[r]}</span>
                      </button>
                    ))}
                  </div>
                )}
              />
            </fieldset>

            <fieldset>
              <legend className="mb-1.5 text-xs font-medium text-muted">Negocios</legend>
              <Controller
                control={form.control}
                name="business_ids"
                render={({ field }) => (
                  <div className="space-y-1.5">
                    {businesses.map((b) => {
                      const checked = field.value.includes(b.id)
                      return (
                        <label
                          key={b.id}
                          className="flex cursor-pointer items-center gap-2.5 rounded-lg px-1 py-1 text-[13px] text-fg"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              field.onChange(checked ? field.value.filter((x) => x !== b.id) : [...field.value, b.id])
                            }
                            className="size-4 accent-[var(--accent)]"
                          />
                          {b.name}
                        </label>
                      )
                    })}
                  </div>
                )}
              />
              {e.business_ids && (
                <p role="alert" className="mt-1 text-xs text-danger">
                  {e.business_ids.message}
                </p>
              )}
            </fieldset>

            <Field label="El enlace caduca en" htmlFor="inv-exp">
              <NativeSelect id="inv-exp" {...form.register('expires_in_hours')}>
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
