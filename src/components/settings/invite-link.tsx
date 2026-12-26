'use client'

import { Check, Copy, TriangleAlert } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { DialogFooter } from '@/components/ui/dialog'
import { Input } from '@/components/ui/field'
import { useToast } from '@/components/ui/toast'
import { copyText } from '@/lib/clipboard'
import { formatDateTime } from '@/lib/format'

export type CreatedInvite = { link: string; email: string; expires_at: string }

/** Enlace de una invitación recién creada, de equipo o de cliente. Solo se puede ver aquí. */
export function InviteLink({
  created,
  timezone,
  onDone,
}: {
  created: CreatedInvite
  timezone: string
  onDone: () => void
}) {
  const toast = useToast()
  const [copied, setCopied] = React.useState(false)
  async function copy() {
    if (!(await copyText(created.link))) {
      toast.error('No se pudo copiar. Selecciona el enlace y cópialo a mano')
      return
    }
    setCopied(true)
    toast.success('Enlace copiado')
    window.setTimeout(() => setCopied(false), 1500)
  }
  return (
    <div className="space-y-4">
      <p className="text-[13px] text-muted">
        Envía este enlace a <span className="font-medium text-fg">{created.email}</span> por un canal privado. Vence:{' '}
        <span className="num text-fg">{formatDateTime(created.expires_at, timezone)}</span>
      </p>
      <div className="flex gap-2">
        <Input
          readOnly
          value={created.link}
          onFocus={(e) => e.currentTarget.select()}
          className="font-mono text-xs"
          aria-label="Enlace de invitación"
        />
        <Button type="button" onClick={copy} aria-label="Copiar enlace">
          {copied ? <Check className="text-success" /> : <Copy />}
        </Button>
      </div>
      <p className="flex items-start gap-2 rounded-xl border border-expense/30 bg-expense-soft px-3 py-2 text-xs text-expense">
        <TriangleAlert className="mt-px size-3.5 shrink-0" aria-hidden />
        Por seguridad no se guarda: cuando cierres esta ventana ya no podrás verlo. Si se pierde, crea otra invitación.
      </p>
      <DialogFooter>
        <Button type="button" variant="primary" onClick={onDone}>
          Listo
        </Button>
      </DialogFooter>
    </div>
  )
}
