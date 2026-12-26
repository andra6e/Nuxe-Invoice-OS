import type { Metadata } from 'next'
import { PasswordForm, ProfileForm } from '@/components/settings/profile-forms'
import { requirePortal } from '@/server/session'

export const metadata: Metadata = { title: 'Tu cuenta' }

export default async function PortalAccountPage() {
  const me = await requirePortal()
  return (
    <div className="max-w-3xl space-y-4">
      <h1 className="text-xl font-semibold tracking-tight text-fg">Tu cuenta</h1>
      <ProfileForm
        email={me.email}
        fullName={me.profile?.full_name ?? null}
        theme={me.profile?.theme ?? 'dark'}
        description="Tu nombre y cómo ves el portal"
      />
      <PasswordForm />
    </div>
  )
}
