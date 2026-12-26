'use client'

import { LoaderCircle, Paperclip, X } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { RECEIPT_ACCEPT, RECEIPT_MAX_BYTES, type ReceiptFolder } from '@/lib/receipts'

/**
 * Adjunta un comprobante: se sube en cuanto se elige (con la sesión de la persona) y el formulario
 * guarda solo su ruta. Si el formulario no se envía, el archivo queda huérfano en el bucket privado.
 */
export function ReceiptInput({
  id,
  businessId,
  folder,
  value,
  onChange,
  disabled,
}: {
  id: string
  businessId: string
  folder: ReceiptFolder
  value: string | null
  onChange: (path: string | null) => void
  disabled?: boolean
}) {
  const input = React.useRef<HTMLInputElement>(null)
  const [name, setName] = React.useState<string | null>(null)
  const [uploading, setUploading] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  async function upload(file: File) {
    setError(null)
    if (file.size > RECEIPT_MAX_BYTES) return setError('El comprobante pesa más de 4 MB')
    setUploading(true)
    try {
      const body = new FormData()
      body.set('business_id', businessId)
      body.set('folder', folder)
      body.set('file', file)
      const res = await fetch('/receipts', { method: 'POST', body })
      const data = (await res.json().catch(() => ({}))) as { path?: string; error?: string }
      if (!res.ok || !data.path) return setError(data.error ?? 'No se pudo subir el comprobante')
      setName(file.name)
      onChange(data.path)
    } catch {
      setError('No se pudo subir el comprobante. Revisa tu conexión')
    } finally {
      setUploading(false)
      if (input.current) input.current.value = ''
    }
  }

  return (
    <div className="space-y-1.5">
      <input
        ref={input}
        id={id}
        type="file"
        accept={RECEIPT_ACCEPT}
        className="sr-only"
        tabIndex={-1}
        disabled={disabled || uploading}
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) void upload(file)
        }}
      />
      {value ? (
        <div className="flex items-center gap-2 rounded-[10px] border border-border bg-surface-2/60 px-3 py-2 text-[13px]">
          <Paperclip className="size-4 shrink-0 text-subtle" aria-hidden />
          <span className="min-w-0 flex-1 truncate text-fg">{name ?? 'Comprobante adjunto'}</span>
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            aria-label="Quitar comprobante"
            onClick={() => {
              setName(null)
              onChange(null)
            }}
            disabled={disabled}
          >
            <X />
          </Button>
        </div>
      ) : (
        <Button type="button" onClick={() => input.current?.click()} disabled={disabled || uploading}>
          {uploading ? <LoaderCircle className="animate-spin" /> : <Paperclip />}
          {uploading ? 'Subiendo…' : 'Adjuntar comprobante'}
        </Button>
      )}
      {error ? (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      ) : (
        !value && <p className="text-xs text-subtle">PDF, PNG, JPG o WebP, hasta 4 MB. Opcional.</p>
      )}
    </div>
  )
}
