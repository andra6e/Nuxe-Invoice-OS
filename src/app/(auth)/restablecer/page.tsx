import type { Metadata } from 'next'
import { AuthCard } from '@/components/auth/auth-card'
import { NewPasswordForm } from '@/components/auth/new-password-form'

export const metadata: Metadata = { title: 'Contraseña nueva' }

// El proxy exige sesión: solo se llega aquí desde el enlace del correo (que la crea) o ya dentro.
export default function ResetPage() {
  return (
    <AuthCard title="Crea tu contraseña nueva">
      <NewPasswordForm />
    </AuthCard>
  )
}
