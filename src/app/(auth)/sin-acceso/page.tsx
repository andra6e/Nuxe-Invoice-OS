import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { AuthCard } from '@/components/auth/auth-card'
import { Button } from '@/components/ui/button'
import { signOut } from '@/server/actions/auth'
import { getMe } from '@/server/session'

export const metadata: Metadata = { title: 'Sin acceso' }

export default async function NoAccessPage() {
  const me = await getMe()
  if (!me) redirect('/login')
  if (me.organizations.length > 0) redirect('/overview')
  if (me.portal) redirect('/portal')
  return (
    <AuthCard
      title="Tu cuenta no tiene acceso"
      description={
        <>
          Entraste como <span className="text-fg">{me.email}</span>, pero esta cuenta no pertenece a ninguna
          organización o su acceso está suspendido. Pide una invitación al propietario.
        </>
      }
    >
      <form action={signOut}>
        <Button type="submit" className="w-full">
          Cerrar sesión
        </Button>
      </form>
    </AuthCard>
  )
}
