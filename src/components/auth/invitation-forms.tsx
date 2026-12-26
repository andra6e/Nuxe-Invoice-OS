'use client'

import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Field, FormError, Input } from '@/components/ui/field'
import { PASSWORD_MIN } from '@/lib/schemas'
import { acceptAsCurrentUser, acceptWithExistingAccount, acceptWithNewAccount } from '@/server/actions/invitations'
import { signOut } from '@/server/actions/auth'
import type { ActionResult } from '@/lib/action'

function useSubmit() {
  const [error, setError] = React.useState<string | null>(null)
  const [fields, setFields] = React.useState<Record<string, string>>({})
  const [pending, start] = React.useTransition()
  const run = (fn: () => Promise<ActionResult | undefined>) =>
    start(async () => {
      setError(null)
      setFields({})
      const r = await fn()
      if (r && !r.ok) {
        setFields(r.fieldErrors ?? {})
        if (!r.fieldErrors || Object.keys(r.fieldErrors).length === 0) setError(r.error)
      }
    })
  return { error, fields, pending, run }
}

export function NewAccountForm({ token, email }: { token: string; email: string }) {
  const { error, fields, pending, run } = useSubmit()
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault()
        const fd = new FormData(e.currentTarget)
        run(() => acceptWithNewAccount(token, Object.fromEntries(fd)))
      }}
    >
      <FormError message={error} />
      <Field label="Correo" htmlFor="inv-email">
        <Input id="inv-email" value={email} readOnly disabled />
      </Field>
      <Field label="Tu nombre" htmlFor="full_name" error={fields.full_name}>
        <Input
          id="full_name"
          name="full_name"
          autoComplete="name"
          required
          autoFocus
          aria-invalid={!!fields.full_name || undefined}
        />
      </Field>
      <Field label="Contraseña" htmlFor="password" hint={`Mínimo ${PASSWORD_MIN} caracteres`} error={fields.password}>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={PASSWORD_MIN}
          aria-invalid={!!fields.password || undefined}
        />
      </Field>
      <Field label="Repítela" htmlFor="confirm" error={fields.confirm}>
        <Input
          id="confirm"
          name="confirm"
          type="password"
          autoComplete="new-password"
          required
          aria-invalid={!!fields.confirm || undefined}
        />
      </Field>
      <Button type="submit" variant="primary" size="lg" loading={pending} className="w-full">
        Crear cuenta y entrar
      </Button>
    </form>
  )
}

export function ExistingAccountForm({ token, email }: { token: string; email: string }) {
  const { error, fields, pending, run } = useSubmit()
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault()
        const fd = new FormData(e.currentTarget)
        run(() => acceptWithExistingAccount(token, Object.fromEntries(fd)))
      }}
    >
      <FormError message={error} />
      <Field label="Correo" htmlFor="inv-email">
        <Input id="inv-email" value={email} readOnly disabled />
      </Field>
      <Field label="Tu contraseña" htmlFor="password" error={fields.password}>
        <Input id="password" name="password" type="password" autoComplete="current-password" required autoFocus />
      </Field>
      <Button type="submit" variant="primary" size="lg" loading={pending} className="w-full">
        Entrar y aceptar
      </Button>
    </form>
  )
}

export function AcceptCurrentForm({ token }: { token: string }) {
  const { error, pending, run } = useSubmit()
  return (
    <div className="space-y-4">
      <FormError message={error} />
      <Button
        variant="primary"
        size="lg"
        loading={pending}
        className="w-full"
        onClick={() => run(() => acceptAsCurrentUser(token))}
      >
        Aceptar invitación
      </Button>
    </div>
  )
}

export function SwitchAccountButton() {
  const [pending, start] = React.useTransition()
  return (
    <Button className="w-full" loading={pending} onClick={() => start(() => signOut())}>
      Cerrar sesión y usar otra cuenta
    </Button>
  )
}
