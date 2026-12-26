'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import Link from 'next/link'
import * as React from 'react'
import { useForm } from 'react-hook-form'
import { Button } from '@/components/ui/button'
import { Field, fieldAria, FormError, Input } from '@/components/ui/field'
import { loginSchema, type LoginInput } from '@/lib/schemas'
import { signIn } from '@/server/actions/auth'

export function LoginForm({ next, notice }: { next?: string; notice?: string }) {
  const form = useForm<LoginInput>({
    resolver: zodResolver(loginSchema) as never,
    defaultValues: { email: '', password: '' },
  })
  const [error, setError] = React.useState<string | null>(null)
  const [pending, start] = React.useTransition()
  const e = form.formState.errors

  const onSubmit = form.handleSubmit((values) => {
    setError(null)
    start(async () => {
      const result = await signIn(values, next)
      if (result && !result.ok) setError(result.error)
    })
  })

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      {notice && (
        <p className="rounded-[10px] border border-border bg-surface-2 px-3 py-2 text-[13px] text-muted">{notice}</p>
      )}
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
      <Field label="Contraseña" htmlFor="password" error={e.password?.message}>
        <Input
          {...fieldAria('password', e.password?.message)}
          {...form.register('password')}
          type="password"
          autoComplete="current-password"
        />
      </Field>
      <Button type="submit" variant="primary" size="lg" loading={pending} className="w-full">
        Entrar
      </Button>
      <p className="text-center text-[13px]">
        <Link href="/recuperar" className="text-muted underline-offset-4 hover:text-fg hover:underline">
          Olvidé mi contraseña
        </Link>
      </p>
    </form>
  )
}
