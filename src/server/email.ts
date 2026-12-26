import 'server-only'
import { hasAdminKey } from '@/lib/supabase/admin'

/**
 * Correo con Resend por su API, sin dependencia (D-094). Hace falta `RESEND_API_KEY`, `EMAIL_FROM` (una dirección
 * del dominio verificado en Resend) y la clave secreta de Supabase, que es la que anota el resultado.
 */
const ENDPOINT = 'https://api.resend.com/emails'
const TIMEOUT = 12_000
const ATTEMPTS = 3

export const emailSender = () => process.env.EMAIL_FROM?.trim() ?? ''
export const emailReady = () =>
  !!process.env.RESEND_API_KEY && /^[^@\s<>]+@[^@\s<>]+$/.test(emailSender()) && hasAdminKey()

export type Email = {
  /** El mismo id en un reintento: el proveedor no lo envía dos veces. */
  id: string
  fromName: string
  replyTo: string | null
  to: string
  subject: string
  text: string
  attachment: { filename: string; content: Buffer }
}
/** `unknown`: el proveedor no llegó a responder. No se puede decir que salió ni que no. */
export type EmailResult = { id: string } | { error: string } | { unknown: true }

export async function sendEmail(mail: Email, wait = 1000): Promise<EmailResult> {
  const name = mail.fromName.replace(/[<>"@,;:\\\s]+/g, ' ').trim()
  const body = JSON.stringify({
    from: name ? `${name} <${emailSender()}>` : emailSender(),
    to: [mail.to],
    subject: mail.subject,
    text: mail.text,
    html: html(mail.text),
    ...(mail.replyTo ? { reply_to: mail.replyTo } : {}),
    attachments: [{ filename: mail.attachment.filename, content: mail.attachment.content.toString('base64') }],
  })
  for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
    if (attempt > 1) await new Promise((r) => setTimeout(r, wait))
    try {
      const res = await fetch(ENDPOINT, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
          'Idempotency-Key': mail.id,
        },
        body,
        cache: 'no-store',
        signal: AbortSignal.timeout(TIMEOUT),
      })
      const data = (await res.json().catch(() => ({}))) as { id?: unknown; name?: string; message?: string }
      if (res.ok && typeof data.id === 'string' && data.id) return { id: data.id }
      if (res.ok || res.status >= 500 || data.name === 'concurrent_idempotent_requests') continue
      console.error('[correo]', res.status, data.name)
      return { error: providerError(res.status, data.name ?? '', data.message ?? '') }
    } catch (e) {
      console.error('[correo] sin respuesta', e instanceof Error ? e.name : 'error')
    }
  }
  return { unknown: true }
}

/** Motivo en español. El texto del proveedor no se muestra: puede llevar datos de la cuenta. */
export function providerError(status: number, name: string, message: string) {
  if (/testing emails/i.test(message))
    return 'Resend está en modo de prueba: verifica tu dominio para escribir a clientes'
  if (/domain/i.test(message) && /verif/i.test(message)) return 'El dominio del remitente no está verificado en Resend'
  if (/quota/i.test(name)) return 'Se alcanzó el límite de correos del plan de Resend'
  if (status === 429) return 'Demasiados correos seguidos. Espera un momento e inténtalo de nuevo'
  if (status === 401 || /api_key/i.test(name)) return 'La clave de Resend no es válida o no permite enviar'
  if (/\bto\b/i.test(message) && (status === 422 || status === 400)) return 'El proveedor no acepta esa dirección'
  return `El proveedor rechazó el correo (${status})`
}

const html = (text: string) =>
  `<div style="font:15px/1.6 -apple-system,'Segoe UI',Roboto,Arial,sans-serif;color:#1a1a1a">${text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\n/g, '<br>')}</div>`
