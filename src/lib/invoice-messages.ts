import { formatAmount, formatDate } from '@/lib/format'
import { longRange } from '@/lib/period'

/** Mensajes con los que se comparte una factura (D-093). Cada negocio puede cambiar los suyos en Configuración. */

export type MessageField = 'whatsapp' | 'email_subject' | 'email_body'
/** Lo que el negocio cambió. Lo que falta usa el texto original. */
export type InvoiceMessages = Partial<Record<MessageField, string>>

export const DEFAULT_MESSAGES: Record<MessageField, string> = {
  whatsapp: `¡Hola, {{client_name}}! ¿Qué tal?

Te comparto la factura correspondiente a los servicios de {{service_period}}.

Total: {{total}} {{currency}}

Adjunto encontrarás el documento con el detalle de los servicios.

¡Muchas gracias por trabajar con {{business_name}}!`,
  email_subject: 'Factura {{invoice_number}} | {{service_period}}',
  email_body: `Hola, {{client_name}}:

Espero que te encuentres muy bien.

Te adjunto la factura correspondiente a los servicios realizados durante {{service_period}}.

Total a pagar: {{total}} {{currency}}

En el documento encontrarás el desglose de los servicios y sus respectivos importes.

Muchas gracias por confiar en {{business_name}}.

Saludos,
{{business_name}}`,
}

export const MESSAGE_LIMITS: Record<MessageField, number> = { whatsapp: 1500, email_subject: 200, email_body: 5000 }

export const VARIABLES = {
  client_name: 'Cliente',
  business_name: 'Negocio',
  invoice_number: 'Número de factura',
  invoice_date: 'Fecha de emisión',
  service_period: 'Período de servicio',
  due_date: 'Vencimiento',
  total: 'Total',
  balance: 'Saldo pendiente',
  currency: 'Moneda',
  invoice_status: 'Estado',
} as const

export type Variable = keyof typeof VARIABLES
export type MessageVars = Record<Variable, string | null>

const TOKEN = /\{\{\s*([^{}]*?)\s*\}\}/g
const isVariable = (key: string): key is Variable => Object.hasOwn(VARIABLES, key)
const tokens = (text: string) => [...text.matchAll(TOKEN)].map((m) => m[1]!)

/** Primer problema de una plantilla, o null. Evita que al cliente le llegue «{{totl}}». */
export function templateProblem(template: string): string | null {
  const unknown = tokens(template).find((t) => !isVariable(t))
  if (unknown !== undefined) return unknown ? `{{${unknown}}} no es una variable` : 'Hay una variable vacía: {{}}'
  if (/\{\{|\}\}/.test(template.replace(TOKEN, ''))) return 'Hay una variable sin cerrar: revisa las llaves {{ }}'
  return null
}

export const hasVariables = (text: string) => /\{\{|\}\}/.test(text)

function fill(parts: string[], vars: MessageVars) {
  const missing = new Set<string>()
  const kept = parts.filter((part) => {
    const empty = tokens(part).filter((t) => !isVariable(t) || !vars[t])
    for (const t of empty) missing.add(isVariable(t) ? VARIABLES[t] : t)
    return empty.length === 0
  })
  const text = kept.map((part) => part.replace(TOKEN, (_, t: Variable) => vars[t]!))
  return { text, missing: [...missing] }
}

/** Un renglón que nombra un dato que la factura no tiene se quita entero, y se dice cuál falta. No se inventa nada. */
export function fillMessage(template: string, vars: MessageVars) {
  const { text, missing } = fill(template.replace(/\r\n?/g, '\n').split('\n'), vars)
  return {
    text: text
      .join('\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim(),
    missing,
  }
}

/** En el asunto lo que se quita es el tramo entre barras: «Factura INV-1 | …» → «Factura INV-1». */
export function fillSubject(template: string, vars: MessageVars) {
  const { text, missing } = fill(template.split('|'), vars)
  return {
    text: text
      .map((s) => s.trim())
      .filter(Boolean)
      .join(' | '),
    missing,
  }
}

type Source = {
  status: 'draft' | 'issued' | 'void'
  overdue: boolean
  number: string | null
  currency: string
  issue_date: string | null
  due_date: string | null
  service_period_start: string | null
  service_period_end: string | null
  total: string
  paid: string
  balance: string
  document: { client: { name: string } }
}

const statusName = (i: Source) =>
  i.status !== 'issued'
    ? null
    : Number(i.balance) === 0
      ? 'Pagada'
      : i.overdue
        ? 'Vencida'
        : Number(i.paid) > 0
          ? 'Pagada en parte'
          : 'Pendiente de pago'

const amount = (value: string) => formatAmount(Number(value).toFixed(2))

export function messageVars(invoice: Source, businessName: string): MessageVars {
  return {
    client_name: invoice.document.client.name || null,
    business_name: businessName || null,
    invoice_number: invoice.number,
    invoice_date: invoice.issue_date && formatDate(invoice.issue_date),
    service_period: longRange(invoice.service_period_start, invoice.service_period_end),
    due_date: invoice.due_date && formatDate(invoice.due_date),
    total: amount(invoice.total),
    balance: amount(invoice.status === 'draft' ? invoice.total : invoice.balance),
    currency: invoice.currency,
    invoice_status: statusName(invoice),
  }
}

/** Para la vista previa de Configuración: datos inventados y rotulados como ejemplo. */
export const sampleVars = (business: { name: string; invoice_prefix: string; base_currency: string }): MessageVars => ({
  client_name: 'Cliente de ejemplo',
  business_name: business.name,
  invoice_number: `${business.invoice_prefix}-000`,
  invoice_date: '01 dic 2026',
  service_period: 'diciembre de 2026',
  due_date: '31 dic 2026',
  total: '1,000.00',
  balance: '400.00',
  currency: business.base_currency,
  invoice_status: 'Pagada en parte',
})

/** País → prefijo y cifras de un número nacional. Sirve para completar un teléfono guardado sin prefijo. */
const DIAL: Record<string, [code: string, lengths: number[]]> = {
  HN: ['504', [8]],
  US: ['1', [10]],
  MX: ['52', [10]],
  GT: ['502', [8]],
  SV: ['503', [8]],
  NI: ['505', [8]],
  CR: ['506', [8]],
  PA: ['507', [8]],
  ES: ['34', [9]],
  AR: ['549', [10]],
  BO: ['591', [8]],
  BR: ['55', [10, 11]],
  CA: ['1', [10]],
  CL: ['56', [9]],
  CO: ['57', [10]],
  CU: ['53', [8]],
  DE: ['49', [10, 11]],
  DO: ['1', [10]],
  EC: ['593', [9]],
  FR: ['33', [9]],
  GB: ['44', [10]],
  IT: ['39', [9, 10]],
  PE: ['51', [9]],
  PR: ['1', [10]],
  PT: ['351', [9]],
  PY: ['595', [9]],
  UY: ['598', [8]],
  VE: ['58', [10]],
}

/** Número con prefijo internacional, solo cifras. El país nunca se supone: sin él hay que escribir el prefijo. */
export function whatsappNumber(
  phone: string,
  country?: string | null,
): { number: string; error?: undefined } | { number?: undefined; error: string } {
  const text = phone.trim()
  if (!text) return { error: 'Escribe el número de WhatsApp' }
  if (!/^\+?[\d\s().\-/]+$/.test(text)) return { error: 'El número tiene caracteres que no son cifras' }
  const digits = text.replace(/\D/g, '')
  const international = text.startsWith('+') ? digits : digits.startsWith('00') ? digits.slice(2) : null
  if (international !== null)
    return /^[1-9]\d{7,14}$/.test(international)
      ? { number: international }
      : { error: 'El número no está completo: revisa el código de país' }
  const dial = country ? DIAL[country] : undefined
  if (dial) {
    const [code, lengths] = dial
    const national = digits.replace(/^0/, '')
    if (lengths.includes(national.length)) return { number: code + national }
    if (digits.startsWith(code) && lengths.includes(digits.length - code.length)) return { number: digits }
  }
  return { error: 'Escríbelo con el código de país, por ejemplo +504 9999 9999' }
}

export const whatsappUrl = (number: string, message: string) =>
  `https://wa.me/${number}?text=${encodeURIComponent(message)}`

export const mailtoUrl = (to: string, subject: string, body: string) =>
  `mailto:${encodeURIComponent(to).replace('%40', '@')}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body.replace(/\n/g, '\r\n'))}`
