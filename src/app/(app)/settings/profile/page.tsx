import type { Metadata } from 'next'
import { PasswordForm, ProfileForm } from '@/components/settings/profile-forms'
import { requireAppContext } from '@/server/session'

export const metadata: Metadata = { title: 'Perfil' }

export default async function ProfilePage() {
  const { me } = await requireAppContext()
  return (
    <div className="max-w-3xl space-y-4">
      <ProfileForm email={me.email} fullName={me.profile?.full_name ?? null} theme={me.profile?.theme ?? 'dark'} />
      <PasswordForm />
    </div>
  )
}
