'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { MailCheck } from 'lucide-react'
import Link from 'next/link'
import * as React from 'react'
import { useForm } from 'react-hook-form'
import type { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Field, fieldAria, FormError, Input } from '@/components/ui/field'
import { recoverSchema } from '@/lib/schemas'
import { requestPasswordReset } from '@/server/actions/auth'

export function RecoverForm() {
  const form = useForm<z.input<typeof recoverSchema>>({
    resolver: zodResolver(recoverSchema) as never,
    defaultValues: { email: '' },
  })
  const [error, setError] = React.useState<string | null>(null)
  const [sent, setSent] = React.useState<string | null>(null)
  const [pending, start] = React.useTransition()
  const e = form.formState.errors

  if (sent) {
    return (
      <div className="space-y-4 text-center">
        <MailCheck className="mx-auto size-8 text-accent" aria-hidden />
        <p className="text-[13px] text-muted" role="status">
          {sent}
        </p>
        <Link href="/login" className="text-[13px] text-muted underline-offset-4 hover:text-fg hover:underline">
          Volver a entrar
        </Link>
      </div>
    )
  }

  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={form.handleSubmit((v) =>
        start(async () => {
          setError(null)
          const r = await requestPasswordReset(v)
          if (r.ok) setSent(r.message ?? 'Revisa tu correo')
          else setError(r.error)
        }),
      )}
    >
      <FormError message={error} />
      <Field label="Correo" htmlFor="email" error={e.email?.message}>
        <Input
          {...fieldAria('email', e.email?.message)}
          {...form.register('email')}
          type="email"
          autoComplete="email"
          autoFocus
        />
      </Field>
      <Button type="submit" variant="primary" size="lg" loading={pending} className="w-full">
        Enviar enlace
      </Button>
      <p className="text-center text-[13px]">
        <Link href="/login" className="text-muted underline-offset-4 hover:text-fg hover:underline">
          Volver
        </Link>
      </p>
    </form>
  )
}
