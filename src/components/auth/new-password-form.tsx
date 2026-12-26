'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import * as React from 'react'
import { useForm } from 'react-hook-form'
import type { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Field, fieldAria, FormError, Input } from '@/components/ui/field'
import { newPasswordSchema, PASSWORD_MIN } from '@/lib/schemas'
import { updatePassword } from '@/server/actions/auth'

export function NewPasswordForm() {
  const form = useForm<z.input<typeof newPasswordSchema>>({
    resolver: zodResolver(newPasswordSchema) as never,
    defaultValues: { password: '', confirm: '' },
  })
  const [error, setError] = React.useState<string | null>(null)
  const [pending, start] = React.useTransition()
  const e = form.formState.errors
  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={form.handleSubmit((v) =>
        start(async () => {
          setError(null)
          const r = await updatePassword(v)
          if (r && !r.ok) setError(r.error)
        }),
      )}
    >
      <FormError message={error} />
      <Field
        label="Contraseña nueva"
        htmlFor="password"
        hint={`Mínimo ${PASSWORD_MIN} caracteres`}
        error={e.password?.message}
      >
        <Input
          {...fieldAria('password', e.password?.message, true)}
          {...form.register('password')}
          type="password"
          autoComplete="new-password"
          autoFocus
        />
      </Field>
      <Field label="Repítela" htmlFor="confirm" error={e.confirm?.message}>
        <Input
          {...fieldAria('confirm', e.confirm?.message)}
          {...form.register('confirm')}
          type="password"
          autoComplete="new-password"
        />
      </Field>
      <Button type="submit" variant="primary" size="lg" loading={pending} className="w-full">
        Guardar y entrar
      </Button>
    </form>
  )
}
