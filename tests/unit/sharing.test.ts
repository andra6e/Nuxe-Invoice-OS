// Mensajes para compartir facturas (D-093) y correo (D-094).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { invoiceHistory } from '@/lib/invoice-history'
import {
  DEFAULT_MESSAGES,
  fillMessage,
  fillSubject,
  mailtoUrl,
  messageVars,
  sampleVars,
  templateProblem,
  whatsappNumber,
  whatsappUrl,
} from '@/lib/invoice-messages'
import { longRange } from '@/lib/period'
import { emailMessageSchema, invoiceMessagesSchema } from '@/lib/schemas'
import { emailReady, providerError, sendEmail } from '@/server/email'
import type { InvoiceActivity } from '@/server/types'

const invoice = {
  status: 'issued' as const,
  overdue: false,
  number: 'AAA-010',
  currency: 'USD',
  issue_date: '2026-12-01',
  due_date: '2026-12-31',
  service_period_start: '2026-12-01',
  service_period_end: '2026-12-31',
  total: '1234.5000',
  paid: '0.0000',
  balance: '1234.5000',
  document: { client: { name: 'Cliente' } },
}
const vars = messageVars(invoice, 'Estudio')

describe('plantillas', () => {
  it('rellena los textos originales', () => {
    const { text, missing } = fillMessage(DEFAULT_MESSAGES.whatsapp, vars)
    expect(missing).toEqual([])
    expect(text).toBe(`¡Hola, Cliente! ¿Qué tal?

Te comparto la factura correspondiente a los servicios de diciembre de 2026.

Total: 1,234.50 USD

Adjunto encontrarás el documento con el detalle de los servicios.

¡Muchas gracias por trabajar con Estudio!`)
    expect(fillSubject(DEFAULT_MESSAGES.email_subject, vars).text).toBe('Factura AAA-010 | diciembre de 2026')
  })

  it('lo que falta se quita y se dice, no se inventa', () => {
    const v = messageVars({ ...invoice, service_period_start: null, service_period_end: null }, 'Estudio')
    const body = fillMessage(DEFAULT_MESSAGES.whatsapp, v)
    expect(body.missing).toEqual(['Período de servicio'])
    expect(body.text).not.toMatch(/servicios de|\{\{|\n{3}/)
    expect(fillSubject(DEFAULT_MESSAGES.email_subject, v)).toEqual({
      text: 'Factura AAA-010',
      missing: ['Período de servicio'],
    })
  })

  it('el estado y el saldo salen de lo cobrado', () => {
    const status = (o: object) => messageVars({ ...invoice, ...o }, 'E').invoice_status
    expect(status({})).toBe('Pendiente de pago')
    expect(status({ paid: '10', balance: '20' })).toBe('Pagada en parte')
    expect(status({ paid: '10', balance: '20', overdue: true })).toBe('Vencida')
    expect(status({ paid: '30', balance: '0.0000' })).toBe('Pagada')
    expect(status({ status: 'draft' })).toBeNull()
    expect(messageVars({ ...invoice, balance: '20.0000' }, 'E').balance).toBe('20.00')
  })

  it('avisa de una variable mal escrita', () => {
    expect(templateProblem('Hola {{ client_name }}')).toBeNull()
    expect(templateProblem('{{totl}}')).toContain('totl')
    expect(templateProblem('{{toString}}')).toContain('no es una variable')
    expect(templateProblem('{{total}')).toContain('sin cerrar')
    for (const t of Object.values(DEFAULT_MESSAGES)) expect(templateProblem(t)).toBeNull()
    expect(invoiceMessagesSchema.safeParse(DEFAULT_MESSAGES).success).toBe(true)
    expect(invoiceMessagesSchema.safeParse({ ...DEFAULT_MESSAGES, email_subject: 'a\nb' }).success).toBe(false)
    expect(Object.values(sampleVars({ name: 'E', invoice_prefix: 'E', base_currency: 'USD' })).every(Boolean)).toBe(
      true,
    )
  })

  it('no deja enviar un correo con una variable sin rellenar', () => {
    const mail = { to: 'A@B.test', subject: 'x', message: 'y' }
    expect(emailMessageSchema.parse(mail)).toEqual({ to: 'a@b.test', subject: 'x', message: 'y', again: false })
    expect(emailMessageSchema.safeParse({ ...mail, message: '{{total}}' }).success).toBe(false)
    expect(emailMessageSchema.safeParse({ ...mail, to: 'a@b.test, c@d.test' }).success).toBe(false)
  })

  it('el período se lee dentro de una frase', () => {
    expect(longRange('2026-02-01', '2026-02-28')).toBe('febrero de 2026')
    expect(longRange('2026-12-01', '2026-12-15')).toBe('1–15 de diciembre de 2026')
    expect(longRange('2026-12-05', '2026-12-05')).toBe('5 de diciembre de 2026')
    expect(longRange('2026-11-01', '2026-12-31')).toBe('noviembre – diciembre de 2026')
    expect(longRange('2025-12-15', '2026-01-14')).toBe('15 de diciembre de 2025 – 14 de enero de 2026')
    expect(longRange(null, null)).toBeNull()
  })
})

describe('WhatsApp', () => {
  it('normaliza el número sin suponer el país', () => {
    expect(whatsappNumber('+504 9000-0000').number).toBe('50490000000')
    expect(whatsappNumber('00504 9000 0000').number).toBe('50490000000')
    expect(whatsappNumber('9000-0000', 'HN').number).toBe('50490000000')
    expect(whatsappNumber('504 9000 0000', 'HN').number).toBe('50490000000')
    expect(whatsappNumber('0412 000 0000', 'VE').number).toBe('584120000000')
    expect(whatsappNumber('9000-0000').error).toContain('código de país')
    expect(whatsappNumber('9000-000', 'HN').error).toContain('código de país')
    expect(whatsappNumber('+504 9').error).toContain('completo')
    expect(whatsappNumber('llámame').error).toBeTruthy()
    expect(whatsappNumber(' ').error).toContain('Escribe')
  })

  it('lleva el mensaje entero en el enlace', () => {
    const url = new URL(whatsappUrl('50490000000', 'Hola & adiós\n¿100%?'))
    expect(url.host + url.pathname).toBe('wa.me/50490000000')
    expect(url.searchParams.get('text')).toBe('Hola & adiós\n¿100%?')
    expect(mailtoUrl('a+b@c.test', 'Uno & dos', 'x\ny')).toBe(
      'mailto:a%2Bb@c.test?subject=Uno%20%26%20dos&body=x%0D%0Ay',
    )
  })
})

describe('historial', () => {
  const source = {
    created_at: '2026-12-01T10:00:00Z',
    issued_at: '2026-12-02T15:00:00Z',
    issue_date: '2026-12-02',
    voided_at: null,
    void_reason: null,
    number: 'AAA-010',
    currency: 'USD',
    allocations: [],
  }
  const act = (o: Partial<InvoiceActivity>): InvoiceActivity => ({
    id: Math.random().toString(),
    kind: 'pdf_downloaded',
    channel: null,
    recipient: null,
    status: 'done',
    provider_id: null,
    error: null,
    at: '2026-12-02T16:00:00Z',
    by: 'Ana',
    ...o,
  })

  it('distingue abrir, copiar, enviar y fallar', () => {
    const titles = invoiceHistory(source, 'UTC', [
      act({ kind: 'email', status: 'sent', recipient: 'a@b.test', provider_id: 'p1', at: '2026-12-03T12:04:00Z' }),
      act({ kind: 'email', status: 'failed', error: 'Sin cuota', at: '2026-12-03T12:03:00Z' }),
      act({ kind: 'email', status: 'unknown', at: '2026-12-03T12:02:00Z' }),
      act({ kind: 'whatsapp_opened', recipient: '+1', at: '2026-12-03T12:01:00Z' }),
      act({ at: '2026-12-02T16:02:00Z' }),
      act({ at: '2026-12-02T16:01:00Z' }),
      act({ kind: 'message_copied', channel: 'whatsapp', at: '2026-12-02T14:00:00Z' }),
    ])
    expect(titles.map((e) => [e.title, e.tone])).toEqual([
      ['Correo enviado correctamente', 'success'],
      ['Error de envío', 'danger'],
      ['Envío sin confirmar', 'neutral'],
      ['WhatsApp abierto', 'neutral'],
      ['PDF descargado ×2', 'neutral'],
      ['Emitida como AAA-010', 'neutral'],
      ['Mensaje copiado', 'neutral'],
      ['Factura creada', 'neutral'],
    ])
    expect(titles[0]!.detail).toBe('a@b.test · Ana · ID p1')
  })
})

describe('correo', () => {
  const mail = {
    id: 'fila-1',
    fromName: 'Estudio, "Norte" <x>',
    replyTo: 'hola@estudio.test',
    to: 'a@b.test',
    subject: 'Factura',
    text: 'Hola <b>\nadiós',
    attachment: { filename: 'AAA-010 - Cliente.pdf', content: Buffer.from('%PDF') },
  }
  const reply = (status: number, body: object) => new Response(JSON.stringify(body), { status })
  const calls = vi.fn<typeof fetch>()

  beforeEach(() => {
    vi.stubEnv('RESEND_API_KEY', 'clave-de-prueba')
    vi.stubEnv('EMAIL_FROM', 'facturas@estudio.test')
    vi.stubEnv('SUPABASE_SECRET_KEY', 'otra-de-prueba')
    vi.stubGlobal('fetch', calls)
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    calls.mockReset()
  })

  it('adjunta el PDF y no deja colar nada en el remitente', async () => {
    calls.mockResolvedValue(reply(200, { id: 'prov-1' }))
    expect(await sendEmail(mail)).toEqual({ id: 'prov-1' })
    const [url, init] = calls.mock.calls[0]!
    const body = JSON.parse(String(init!.body))
    expect(url).toBe('https://api.resend.com/emails')
    expect(new Headers(init!.headers).get('idempotency-key')).toBe('fila-1')
    expect(body).toMatchObject({
      from: 'Estudio Norte x <facturas@estudio.test>',
      to: ['a@b.test'],
      reply_to: 'hola@estudio.test',
      text: 'Hola <b>\nadiós',
      attachments: [{ filename: 'AAA-010 - Cliente.pdf', content: Buffer.from('%PDF').toString('base64') }],
    })
    expect(body.html).toContain('Hola &lt;b&gt;<br>adiós')
  })

  it('reintenta con la misma clave y, sin respuesta, no afirma nada', async () => {
    calls.mockRejectedValueOnce(new TypeError('red')).mockResolvedValueOnce(reply(503, {}))
    calls.mockResolvedValueOnce(reply(200, { id: 'prov-2' }))
    expect(await sendEmail(mail, 0)).toEqual({ id: 'prov-2' })
    expect(new Set(calls.mock.calls.map(([, i]) => new Headers(i!.headers).get('idempotency-key')))).toEqual(
      new Set(['fila-1']),
    )
    calls.mockReset().mockImplementation(async () => reply(200, {}))
    expect(await sendEmail(mail, 0)).toEqual({ unknown: true })
    expect(calls).toHaveBeenCalledTimes(3)
  })

  it('un rechazo es un error, en español y sin repetir', async () => {
    calls.mockResolvedValue(
      reply(403, { name: 'validation_error', message: 'The x.test domain is not verified. Please, add and verify' }),
    )
    expect(await sendEmail(mail, 0)).toEqual({ error: 'El dominio del remitente no está verificado en Resend' })
    expect(calls).toHaveBeenCalledTimes(1)
    expect(providerError(403, '', 'You can only send testing emails to your own email address')).toContain('prueba')
    expect(providerError(401, 'missing_api_key', '')).toContain('clave')
    expect(providerError(429, 'daily_quota_exceeded', '')).toContain('límite')
    expect(providerError(429, 'rate_limit_exceeded', '')).toContain('seguidos')
    expect(providerError(422, 'validation_error', 'Invalid `to` field')).toContain('dirección')
  })

  it('sin configurar no está listo', () => {
    expect(emailReady()).toBe(true)
    vi.stubEnv('EMAIL_FROM', 'Estudio <a@b.test>')
    expect(emailReady()).toBe(false)
    vi.stubEnv('EMAIL_FROM', 'a@b.test')
    vi.stubEnv('RESEND_API_KEY', '')
    expect(emailReady()).toBe(false)
  })
})
