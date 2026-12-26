import type { Metadata } from 'next'
import Link from 'next/link'
import { AuthCard } from '@/components/auth/auth-card'
import {
  AcceptCurrentForm,
  ExistingAccountForm,
  NewAccountForm,
  SwitchAccountButton,
} from '@/components/auth/invitation-forms'
import { formatDateTime } from '@/lib/format'
import { hasAdminKey } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'
import { getInvitationPreview } from '@/server/invitations'

export const metadata: Metadata = {
  title: 'Invitación',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
}

const CLOSED: Record<string, string> = {
  accepted: 'Esta invitación ya se aceptó. Entra con tu cuenta.',
  revoked: 'Esta invitación fue revocada. Pide una nueva al propietario.',
  expired: 'Esta invitación caducó. Pide una nueva al propietario.',
}

export default async function InvitationPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params

  if (!hasAdminKey()) {
    return (
      <AuthCard
        title="Falta configuración"
        description="El servidor no tiene la clave SUPABASE_SECRET_KEY, necesaria para validar invitaciones. Avisa al administrador."
      >
        <Link href="/login" className="text-[13px] text-muted hover:text-fg">
          Ir a entrar
        </Link>
      </AuthCard>
    )
  }

  const preview = await getInvitationPreview(token)
  if (!preview) {
    return (
      <AuthCard
        title="Enlace no válido"
        description="La invitación no existe o el enlace está incompleto. Copia el enlace completo o pide uno nuevo."
      >
        <Link href="/login" className="text-[13px] text-muted hover:text-fg">
          Ir a entrar
        </Link>
      </AuthCard>
    )
  }

  if (preview.status !== 'pending') {
    return (
      <AuthCard title="Invitación cerrada" description={CLOSED[preview.status]}>
        <Link href="/login" className="text-[13px] text-muted hover:text-fg">
          Ir a entrar
        </Link>
      </AuthCard>
    )
  }

  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  const sessionEmail = (data?.claims?.email as string | undefined)?.toLowerCase() ?? null

  const summary = preview.client ? (
    <>
      <span className="text-fg">{preview.organization}</span> te da acceso a las facturas de{' '}
      <span className="text-fg">{preview.client}</span>. Vence: {formatDateTime(preview.expires_at)}
    </>
  ) : (
    <>
      <span className="text-fg">{preview.organization}</span> te invita como{' '}
      <span className="text-fg">{preview.role}</span> a{' '}
      <span className="text-fg">{preview.businesses.join(' y ')}</span>. Vence: {formatDateTime(preview.expires_at)}
    </>
  )

  if (sessionEmail && sessionEmail !== preview.email) {
    return (
      <AuthCard
        title="Estás con otra cuenta"
        description={
          <>
            Esta invitación es para {preview.email}, pero entraste como {sessionEmail}.
          </>
        }
      >
        <SwitchAccountButton />
      </AuthCard>
    )
  }

  if (sessionEmail) {
    return (
      <AuthCard title={preview.client ? 'Entra a tu portal' : 'Únete al equipo'} description={summary}>
        <AcceptCurrentForm token={token} />
      </AuthCard>
    )
  }

  return (
    <AuthCard title={preview.user_exists ? 'Entra para aceptar' : 'Crea tu cuenta'} description={summary}>
      {preview.user_exists ? (
        <ExistingAccountForm token={token} email={preview.email} />
      ) : (
        <NewAccountForm token={token} email={preview.email} />
      )}
    </AuthCard>
  )
}
