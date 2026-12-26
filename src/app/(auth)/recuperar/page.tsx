import type { Metadata } from 'next'
import { AuthCard } from '@/components/auth/auth-card'
import { RecoverForm } from '@/components/auth/recover-form'

export const metadata: Metadata = { title: 'Recuperar acceso' }

export default function RecoverPage() {
  return (
    <AuthCard title="Recuperar acceso" description="Te enviaremos un enlace para crear una contraseña nueva.">
      <RecoverForm />
    </AuthCard>
  )
}
