'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { Monitor, Moon, Sun } from 'lucide-react'
import { useForm, useWatch } from 'react-hook-form'
import type { z } from 'zod'
import { useActionForm } from '@/components/forms/use-action-form'
import { Button } from '@/components/ui/button'
import { Field, fieldAria, FormError, Input } from '@/components/ui/field'
import { Panel, PanelHeader } from '@/components/ui/panel'
import { newPasswordSchema, PASSWORD_MIN, profileSchema } from '@/lib/schemas'
import { cn } from '@/lib/utils'
import { changePassword } from '@/server/actions/auth'
import { updateProfile } from '@/server/actions/settings'

type ProfileValues = z.input<typeof profileSchema>

const THEME_OPTIONS = [
  { value: 'dark', label: 'Oscuro', icon: Moon },
  { value: 'light', label: 'Claro', icon: Sun },
  { value: 'system', label: 'Sistema', icon: Monitor },
] as const

export function ProfileForm({
  email,
  fullName,
  theme,
  description = 'Cómo te ven los demás miembros',
}: {
  email: string
  fullName: string | null
  theme: string
  description?: string
}) {
  const form = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema) as never,
    defaultValues: { full_name: fullName ?? '', theme: theme as ProfileValues['theme'] },
  })
  const { onSubmit, pending, formError } = useActionForm(form, updateProfile, {
    onSuccess: () => form.reset(form.getValues()),
  })
  const current = useWatch({ control: form.control, name: 'theme' })
  const e = form.formState.errors

  return (
    <Panel>
      <PanelHeader title="Perfil" description={description} />
      <form onSubmit={onSubmit} noValidate className="space-y-4 px-5 pb-5">
        <FormError message={formError} />
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Nombre" htmlFor="p-name" error={e.full_name?.message}>
            <Input {...fieldAria('p-name', e.full_name?.message)} {...form.register('full_name')} autoComplete="name" />
          </Field>
          <Field label="Correo" htmlFor="p-email" hint="Para cambiarlo, pide al propietario una invitación nueva">
            <Input id="p-email" value={email} readOnly disabled aria-describedby="p-email-hint" />
          </Field>
        </div>
        <fieldset>
          <legend className="mb-1.5 text-xs font-medium text-muted">Tema</legend>
          <div className="flex flex-wrap gap-2" role="radiogroup">
            {THEME_OPTIONS.map((o) => {
              const Icon = o.icon
              const active = current === o.value
              return (
                <button
                  key={o.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => form.setValue('theme', o.value, { shouldDirty: true })}
                  className={cn(
                    'flex h-9 items-center gap-2 rounded-[10px] border px-3.5 text-[13px] font-medium transition-colors',
                    active
                      ? 'border-accent/50 bg-accent-soft text-fg'
                      : 'border-border text-muted hover:bg-surface-2 hover:text-fg',
                  )}
                >
                  <Icon className="size-4" aria-hidden /> {o.label}
                </button>
              )
            })}
          </div>
        </fieldset>
        <div className="flex justify-end">
          <Button type="submit" variant="primary" loading={pending} disabled={!form.formState.isDirty}>
            Guardar perfil
          </Button>
        </div>
      </form>
    </Panel>
  )
}

type PasswordValues = z.input<typeof newPasswordSchema>

export function PasswordForm() {
  const form = useForm<PasswordValues>({
    resolver: zodResolver(newPasswordSchema) as never,
    defaultValues: { password: '', confirm: '' },
  })
  const { onSubmit, pending, formError } = useActionForm(form, changePassword, { onSuccess: () => form.reset() })
  const e = form.formState.errors
  return (
    <Panel>
      <PanelHeader
        title="Contraseña"
        description={`Mínimo ${PASSWORD_MIN} caracteres. Una frase larga es más segura que símbolos raros.`}
      />
      <form onSubmit={onSubmit} noValidate className="space-y-4 px-5 pb-5">
        <FormError message={formError} />
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Contraseña nueva" htmlFor="pw-new" error={e.password?.message}>
            <Input
              {...fieldAria('pw-new', e.password?.message)}
              {...form.register('password')}
              type="password"
              autoComplete="new-password"
            />
          </Field>
          <Field label="Repítela" htmlFor="pw-confirm" error={e.confirm?.message}>
            <Input
              {...fieldAria('pw-confirm', e.confirm?.message)}
              {...form.register('confirm')}
              type="password"
              autoComplete="new-password"
            />
          </Field>
        </div>
        <div className="flex justify-end">
          <Button type="submit" loading={pending}>
            Cambiar contraseña
          </Button>
        </div>
      </form>
    </Panel>
  )
}
