import type { Metadata } from 'next'
import { AuthCard } from '@/components/auth/auth-card'
import { LoginForm } from '@/components/auth/login-form'
import { safeNext } from '@/lib/schemas'

export const metadata: Metadata = { title: 'Entrar' }

const NOTICES: Record<string, string> = {
  link: 'El enlace caducó o ya se usó. Pide uno nuevo.',
  signed_out: 'Sesión cerrada.',
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>
}) {
  const sp = await searchParams
  return (
    <AuthCard title="Entrar" description="Acceso solo por invitación.">
      <LoginForm next={safeNext(sp.next)} notice={sp.error ? NOTICES[sp.error] : undefined} />
    </AuthCard>
  )
}
