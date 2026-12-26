'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { DEFAULT_MESSAGES } from '@/lib/invoice-messages'
import { emailMessageSchema, invoiceMessagesSchema, loggedActivitySchema } from '@/lib/schemas'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'
import { emailReady, sendEmail } from '../email'
import { dbErrorMessage, fail, ok, zodFieldErrors, type ActionResult } from '../errors'
import { invoiceDetailFile, invoiceFileName } from '../invoice-files'
import { getInvoice } from '../queries'
import { allowRequest, TOO_MANY } from '../rate-limit'
import { requireAppContext } from '../session'

const uuid = z.uuid()
const STALE = 'Recarga la página e inténtalo de nuevo'

/** Anota lo que la persona hizo (copiar, abrir WhatsApp…). Nunca es la confirmación de un envío. */
export async function logInvoiceActivity(invoiceId: string, input: unknown): Promise<ActionResult<null>> {
  const parsed = loggedActivitySchema.safeParse(input)
  if (!parsed.success || !uuid.safeParse(invoiceId).success) return fail(STALE)
  const supabase = await createClient()
  const { error } = await supabase.rpc('log_invoice_activity', { p: { ...parsed.data, invoice_id: invoiceId } })
  if (error) return fail(dbErrorMessage(error))
  revalidatePath(`/invoices/${invoiceId}`)
  return ok(null)
}

/**
 * Envía la factura con su PDF. Queda «enviada» solo si el proveedor la acepta y devuelve su identificador.
 * `again` confirma que se repite a una dirección a la que ya se envió.
 */
export async function sendInvoiceEmail(
  invoiceId: string,
  input: unknown,
  idempotencyKey: string,
): Promise<ActionResult<null>> {
  const parsed = emailMessageSchema.safeParse(input)
  if (!parsed.success) return fail('Revisa los datos', zodFieldErrors(parsed.error.issues))
  if (!uuid.safeParse(invoiceId).success || !uuid.safeParse(idempotencyKey).success) return fail(STALE)
  if (!emailReady()) return fail('El envío de correos no está configurado todavía')
  const { to, subject, message, again } = parsed.data

  const [{ businesses }, invoice] = await Promise.all([requireAppContext(), getInvoice(invoiceId)])
  const business = businesses.find((b) => b.id === invoice?.business_id)
  if (!invoice || !business || !invoice.can.share || !invoice.can.download)
    return fail('Esa factura no se puede enviar o no tienes permiso')

  const supabase = await createClient()
  const { data: claims } = await supabase.auth.getClaims()
  const userId = claims?.claims?.sub ?? null
  if (!(await allowRequest('document', userId ?? 'anónimo'))) return fail(TOO_MANY)
  // El documento va antes de reservar el envío: si no se puede generar, no hay nada a medias.
  let file: Buffer
  try {
    file = await invoiceDetailFile(invoice, 'pdf', userId)
  } catch (e) {
    console.error('[correo] no se pudo generar el PDF', e instanceof Error ? e.message : e)
    return fail('No se pudo generar el PDF. No se envió nada')
  }

  const { data, error } = await supabase.rpc('start_invoice_email', {
    p: { invoice_id: invoiceId, to, subject, again, idempotency_key: idempotencyKey },
  })
  if (error) return fail(dbErrorMessage(error))
  const mail = data as unknown as { id: string; status: string; error: string | null; fresh: boolean }
  if (!mail.fresh) {
    if (mail.status === 'sent') return ok(null, 'Este correo ya se había enviado')
    return fail(mail.error ?? 'El envío sigue en proceso. Míralo en el historial antes de repetirlo')
  }

  const result = await sendEmail({
    id: mail.id,
    fromName: business.name,
    replyTo: business.email,
    to,
    subject,
    text: message,
    attachment: { filename: invoiceFileName(invoice, 'pdf'), content: file },
  })
  if (!('unknown' in result)) {
    const finish = () =>
      createAdminClient().rpc('finish_invoice_email', {
        p_id: mail.id,
        p_provider_id: 'id' in result ? result.id : null,
        p_error: 'error' in result ? result.error : null,
      })
    let saved = await finish()
    if (saved.error) saved = await finish()
    if (saved.error) console.error('[correo] no se pudo anotar el resultado', saved.error.code, saved.error.message)
  }
  revalidatePath(`/invoices/${invoiceId}`)
  if ('unknown' in result)
    return fail('El proveedor no respondió: no sabemos si salió. Compruébalo en Resend antes de repetirlo')
  return 'error' in result ? fail(result.error) : ok(null, 'Correo enviado')
}

/** Mensajes de un negocio. Un texto igual al original no se guarda: así recibe las mejoras del original. */
export async function saveInvoiceMessages(businessId: string, input: unknown): Promise<ActionResult<null>> {
  const parsed = invoiceMessagesSchema.safeParse(input)
  if (!parsed.success) return fail('Revisa los datos', zodFieldErrors(parsed.error.issues))
  if (!uuid.safeParse(businessId).success) return fail(STALE)
  const m = parsed.data
  const own = (key: keyof typeof m) => (m[key] === DEFAULT_MESSAGES[key] ? null : m[key])
  const supabase = await createClient()
  const { error } = await supabase.rpc('save_invoice_messages', {
    p: {
      business_id: businessId,
      whatsapp: own('whatsapp'),
      email_subject: own('email_subject'),
      email_body: own('email_body'),
    },
  })
  if (error) return fail(dbErrorMessage(error))
  revalidatePath('/', 'layout')
  return ok(null, 'Mensajes guardados')
}
