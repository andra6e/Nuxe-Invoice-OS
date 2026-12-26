import { DATE_PARAMS, SORT_PARAMS } from './invoice-list'
import { hasVariables, MESSAGE_LIMITS, templateProblem, type MessageField } from './invoice-messages'
import { z } from 'zod'
import { CLIENT_STATUSES, CLIENT_TYPES, SERVICE_CATEGORIES, SERVICE_UNITS } from './catalog'

/**
 * Esquemas compartidos entre formulario (cliente) y acción (servidor).
 * El cliente valida para responder rápido; el servidor vuelve a validar y la base de datos tiene la última palabra.
 * Los formularios trabajan con texto; los campos opcionales vacíos se envían como null.
 * Todo esquema debe aceptar también su propia salida (null en opcionales), porque react-hook-form
 * entrega al servidor los valores ya transformados por el resolver.
 */

// Sin esto Zod prueba `eval` en el navegador, que la política de contenido bloquea y registra (D-062).
z.config({ jitless: true })

const text = (max: number) => z.string().trim().max(max, `Máximo ${max} caracteres`)
const optionalText = (max: number) =>
  text(max)
    .nullish()
    .transform((v) => (v ? v : null))

export const emailSchema = z.string().trim().toLowerCase().pipe(z.email('Escribe un correo válido'))

export const PASSWORD_MIN = 10
export const passwordSchema = z
  .string()
  .min(PASSWORD_MIN, `Usa al menos ${PASSWORD_MIN} caracteres`)
  .max(72, 'Máximo 72 caracteres')

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Escribe tu contraseña'),
})

export const recoverSchema = z.object({ email: emailSchema })

export const newPasswordSchema = z
  .object({ password: passwordSchema, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { path: ['confirm'], message: 'Las contraseñas no coinciden' })

export const THEMES = ['dark', 'light', 'system'] as const
export const themeSchema = z.enum(THEMES)

export const profileSchema = z.object({
  full_name: optionalText(120),
  theme: themeSchema,
})

export const organizationSchema = z.object({
  name: text(120).min(1, 'Escribe el nombre'),
  reporting_currency: z.string().regex(/^[A-Z]{3}$/, 'Elige una moneda'),
  timezone: text(64).min(1, 'Elige una zona horaria'),
  revenue_recognition: z.enum(['service_period', 'issue_date']),
})

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Color en formato #RRGGBB')

export const paymentInstructionSchema = z.object({
  title: text(80).min(1, 'Ponle un título'),
  lines: z.array(text(200)).max(12, 'Máximo 12 líneas'),
})

export const businessSchema = z.object({
  name: text(120).min(1, 'Escribe el nombre del negocio'),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .max(60)
    .regex(/^([a-z0-9]+(-[a-z0-9]+)*)?$/, 'Solo minúsculas, números y guiones')
    .nullish()
    .transform((v) => (v ? v : null)),
  invoice_prefix: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{2,6}$/, 'De 2 a 6 letras, sin números ni espacios'),
  base_currency: z.string().regex(/^[A-Z]{3}$/, 'Elige una moneda'),
  default_due_days: z.coerce
    .number<string | number>({ error: 'Escribe un número de días' })
    .int('Solo días enteros')
    .min(0, 'Mínimo 0')
    .max(365, 'Máximo 365'),
  accent: hex,
  legal_name: optionalText(160),
  tax_id: optionalText(40),
  address: optionalText(300),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .nullish()
    .transform((v) => (v ? v : null))
    .pipe(z.email('Escribe un correo válido').nullable()),
  phone: optionalText(40),
  default_terms: optionalText(2000),
})

export const businessSettingsSchema = businessSchema.extend({
  active: z.boolean(),
  payment_instructions: z.array(paymentInstructionSchema).max(8, 'Máximo 8 métodos de pago'),
})

export const inviteSchema = z.object({
  email: emailSchema,
  role: z.enum(['finance_manager', 'team_member'], { error: 'Elige un rol' }),
  business_ids: z.array(z.uuid()).min(1, 'Elige al menos un negocio'),
  expires_in_hours: z.coerce.number<string | number>().int().min(1).max(336),
})

export const clientInviteSchema = inviteSchema.pick({ email: true, expires_in_hours: true })

export const memberAccessSchema = z.object({
  user_id: z.uuid(),
  status: z.enum(['active', 'suspended']),
  businesses: z.array(
    z.object({
      business_id: z.uuid(),
      role: z.enum(['finance_manager', 'team_member']),
      extra_permissions: z.array(z.string().max(60)).max(20),
    }),
  ),
})

export const exchangeRateSchema = z
  .object({
    base: z.string().regex(/^[A-Z]{3}$/, 'Elige una moneda'),
    quote: z.string().regex(/^[A-Z]{3}$/, 'Elige una moneda'),
    rate: z
      .string()
      .trim()
      .regex(/^\d{1,10}(\.\d{1,10})?$/, 'Escribe la tasa con punto decimal, por ejemplo 24.6512')
      .refine((v) => Number(v) > 0, 'La tasa tiene que ser mayor que cero'),
    effective_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Elige una fecha'),
    note: optionalText(300),
    overrides_id: z
      .string()
      .nullish()
      .transform((v) => (v ? v : null))
      .pipe(z.uuid().nullable()),
  })
  .refine((v) => v.base !== v.quote, { path: ['quote'], message: 'Elige dos monedas distintas' })

// ───────────────────────── clientes y servicios

const optionalEmail = z
  .string()
  .trim()
  .toLowerCase()
  .nullish()
  .transform((v) => (v ? v : null))
  .pipe(z.email('Escribe un correo válido').nullable())

export const clientSchema = z.object({
  name: text(200).min(1, 'Escribe el nombre del cliente'),
  client_type: z.enum(CLIENT_TYPES, { error: 'Elige un tipo' }),
  email: optionalEmail,
  phone: optionalText(40),
  country: z
    .string()
    .trim()
    .toUpperCase()
    .nullish()
    .transform((v) => (v ? v : null))
    .pipe(
      z
        .string()
        .regex(/^[A-Z]{2}$/, 'Elige un país')
        .nullable(),
    ),
  address: optionalText(500),
  tax_id: optionalText(40),
  notes: optionalText(4000),
  business_ids: z.array(z.uuid()).min(1, 'Elige al menos un negocio'),
})

export const clientUpdateSchema = clientSchema.extend({ status: z.enum(CLIENT_STATUSES) })

/** Contacto que se escribe al compartir una factura y se guarda en la ficha. */
export const clientContactSchema = z.union([
  z.strictObject({ email: emailSchema }),
  z.strictObject({ phone: text(40).min(1, 'Escribe el teléfono') }),
])

/** Cliente final creado desde la ficha de la agencia: hereda los negocios de la agencia. */
export const endClientSchema = clientSchema
  .omit({ business_ids: true })
  .extend({ client_type: z.enum(['company', 'person'], { error: 'Elige un tipo' }) })

/** Parámetros de la lista de clientes que llegan por la URL. Cualquier valor raro vuelve al predeterminado. */
export const clientListParamsSchema = z.object({
  q: z.string().trim().max(100).catch(''),
  tipo: z.enum(CLIENT_TYPES).optional().catch(undefined),
  estado: z.enum(['active', 'archived', 'all']).catch('active'),
  orden: z.enum(['name', 'recent']).catch('name'),
  pagina: z.coerce.number().int().min(1).max(10_000).catch(1),
  por: z.coerce
    .number()
    .refine((n) => [10, 25, 50].includes(n))
    .catch(25),
  agencia: z.uuid().optional().catch(undefined),
})

export const serviceSchema = z.object({
  name: text(120).min(1, 'Escribe el nombre del servicio'),
  category: z.enum(SERVICE_CATEGORIES, { error: 'Elige una categoría' }),
  unit: z.enum(SERVICE_UNITS, { error: 'Elige una unidad' }),
  // Texto con punto decimal; la base comprueba los decimales de la moneda. Vacío = sin precio sugerido.
  default_price: z
    .string()
    .trim()
    .nullish()
    .transform((v) => (v ? v : null))
    .pipe(
      z
        .string()
        .regex(/^\d{1,14}(\.\d{1,4})?$/, 'Escribe el precio con punto decimal, por ejemplo 150.00')
        .nullable(),
    ),
  currency: z.string().regex(/^[A-Z]{3}$/, 'Elige una moneda'),
  description: optionalText(2000),
  active: z.boolean(),
  is_default: z.boolean(),
})

export type ClientInput = z.input<typeof clientSchema>
export type ClientUpdateInput = z.input<typeof clientUpdateSchema>
export type EndClientInput = z.input<typeof endClientSchema>
export type ServiceInput = z.input<typeof serviceSchema>

export type LoginInput = z.input<typeof loginSchema>
export type BusinessInput = z.input<typeof businessSchema>
export type BusinessSettingsInput = z.input<typeof businessSettingsSchema>
export type InviteInput = z.input<typeof inviteSchema>
export type ClientInviteInput = z.input<typeof clientInviteSchema>
export type ExchangeRateInput = z.input<typeof exchangeRateSchema>

/**
 * Ruta interna segura para redirigir después de iniciar sesión (evita redirecciones abiertas).
 * Los navegadores quitan tabuladores y saltos de línea y tratan «\» como «/»: `/⇥/otro.com` saldría del sitio.
 * Por eso se rechazan esos caracteres y se comprueba además a dónde resuelve la URL.
 */
export function safeNext(next: string | null | undefined, fallback = '/overview') {
  if (!next || next.length > 2000 || !next.startsWith('/') || /[\u0000-\u0020\u007f\\]/.test(next)) return fallback
  try {
    const base = 'http://interno.invalid'
    const url = new URL(next, base)
    return url.origin === base && !url.pathname.startsWith('//') ? url.pathname + url.search + url.hash : fallback
  } catch {
    return fallback
  }
}

// ───────────────────────── facturas

/** Número escrito por una persona, con punto decimal. La base comprueba los decimales de la moneda. */
const decimalText = z
  .string()
  .trim()
  .regex(/^(\d{1,9}(\.\d{0,10})?)?$/, 'Usa solo números y punto decimal')
const optionalDecimal = decimalText.nullish().transform((v) => (v ? v : null))
const optionalId = z
  .string()
  .nullish()
  .transform((v) => (v ? v : null))
  .pipe(z.uuid().nullable())
const optionalDay = z
  .string()
  .nullish()
  .transform((v) => (v ? v : null))
  .pipe(
    z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Elige una fecha')
      .nullable(),
  )

export const invoiceItemSchema = z
  .object({
    end_client_id: optionalId,
    service_id: optionalId,
    item_type: z.enum(['service', 'expense_reimbursement', 'other']),
    description: text(500).min(1, 'Describe la línea'),
    quantity: decimalText.refine((v) => Number(v) > 0, 'Cantidad mayor que cero'),
    unit_price: decimalText.min(1, 'Falta el precio'),
    line_discount: optionalDecimal,
    drive_url: z
      .string()
      .trim()
      .max(2000, 'Enlace demasiado largo')
      .nullish()
      .transform((v) => (v ? v : null))
      .pipe(
        z
          .string()
          .regex(/^https:\/\/[^\s<>"]+$/, 'Debe empezar por https://')
          .nullable(),
      ),
    notes: optionalText(1000),
    service_period_start: optionalDay,
    service_period_end: optionalDay,
  })
  .refine((v) => !v.service_period_start === !v.service_period_end, {
    path: ['service_period_end'],
    message: 'Completa las dos fechas',
  })
  .refine((v) => !v.service_period_start || !v.service_period_end || v.service_period_end >= v.service_period_start, {
    path: ['service_period_end'],
    message: 'Termina antes de empezar',
  })

export const invoiceDraftSchema = z
  .object({
    client_id: z.uuid({ error: 'Elige un cliente' }),
    currency: z.string().regex(/^[A-Z]{3}$/, 'Elige una moneda'),
    issue_date: optionalDay,
    due_date: optionalDay,
    service_period_start: optionalDay,
    service_period_end: optionalDay,
    contract_number: optionalText(60),
    invoice_discount: optionalDecimal,
    notes: optionalText(4000),
    terms: optionalText(4000),
    internal_notes: optionalText(4000),
    tax_rate_ids: z.array(z.uuid()).max(5, 'Máximo 5 impuestos'),
    items: z.array(invoiceItemSchema).max(200, 'Máximo 200 líneas'),
  })
  .refine((v) => !v.issue_date || !v.due_date || v.due_date >= v.issue_date, {
    path: ['due_date'],
    message: 'No puede ser anterior a la emisión',
  })
  .refine((v) => !v.service_period_start === !v.service_period_end, {
    path: ['service_period_end'],
    message: 'Completa las dos fechas del período',
  })
  .refine((v) => !v.service_period_start || !v.service_period_end || v.service_period_end >= v.service_period_start, {
    path: ['service_period_end'],
    message: 'El período termina antes de empezar',
  })

/** Condiciones y contrato pactados con un cliente en un negocio: el editor los propone al elegirlo. */
export const clientBillingSchema = z.object({
  payment_terms: optionalText(4000),
  contract_number: optionalText(60),
})
export type ClientBillingInput = z.input<typeof clientBillingSchema>

export type InvoiceDraftInput = z.input<typeof invoiceDraftSchema>

const invoiceStatusParam = z.enum(['all', 'draft', 'pending', 'overdue', 'paid', 'void'])
export const invoiceListParamsSchema = z.object({
  q: z.string().trim().max(100).catch(''),
  estado: invoiceStatusParam.catch('all'),
  fecha: z.enum(DATE_PARAMS).catch('emision'),
  orden: z.enum(SORT_PARAMS).nullable().catch(null),
  dir: z.enum(['asc', 'desc']).catch('desc'),
})

/** Cambio directo de una factura (D-091). `seen` es lo que la persona veía: si ya no coincide, la base no cambia nada. */
export const quickEditSchema = z.object({
  field: z.enum(['status', 'number', 'total', 'paid', 'balance', 'payment']),
  value: z.string().trim().max(30),
  seen: z.object({
    status: z.enum(['draft', 'issued', 'void']),
    number: z.string().max(40).nullable(),
    total: z.string().max(30),
    paid: z.string().max(30),
  }),
  date: z.iso.date().nullish(),
  method_id: z.uuid().nullish(),
  reference: optionalText(120),
  reason: optionalText(500),
})
export type QuickEditInput = z.input<typeof quickEditSchema>

/** Filtros de la lista cuando el navegador pide las facturas de un mes. */
export const invoiceMonthSchema = z.object({
  q: z.string().trim().max(100),
  estado: invoiceStatusParam,
  fecha: z.enum(DATE_PARAMS),
  orden: z.enum(SORT_PARAMS).nullable(),
  dir: z.enum(['asc', 'desc']),
  from: z.iso.date().nullable(),
  to: z.iso.date().nullable(),
  businessId: z.uuid().nullable(),
})

/** Búsqueda y página de una lista simple. */
export const searchParamsSchema = z.object({
  q: z.string().trim().max(100).catch(''),
  pagina: z.coerce.number().int().min(1).max(10_000).catch(1),
  por: z.coerce
    .number()
    .refine((n) => [10, 25, 50].includes(n))
    .catch(25),
})

export const movementListParamsSchema = searchParamsSchema.extend({
  tipo: z.enum(['todos', 'entradas', 'salidas', 'anulados']).catch('todos'),
})

/** Búsqueda de la tabla de movimientos recientes del Resumen. */
export const recentMovementsSchema = z.object({
  q: z.string().trim().max(100),
  tipo: z.enum(['todos', 'entradas', 'salidas', 'anulados']),
  moneda: z.string().regex(/^[A-Z]{3}$/),
  negocio: z.uuid().nullable(),
})

export const taxRateSchema = z.object({
  name: text(60).min(1, 'Ponle un nombre'),
  rate: z
    .string()
    .trim()
    .regex(/^\d{1,3}(\.\d{1,4})?$/, 'Porcentaje con punto decimal, por ejemplo 15')
    .refine((v) => Number(v) <= 100, 'Como máximo 100'),
  active: z.boolean(),
})

export type TaxRateInput = z.input<typeof taxRateSchema>

// ───────────────────────── cobros y gastos (Fases 4 y 5)

/** Importe positivo escrito por una persona. La base vuelve a comprobar los decimales de la moneda. */
const amountText = z
  .string()
  .trim()
  .regex(/^\d{1,9}(\.\d{1,10})?$/, 'Escribe un importe, por ejemplo 1500.50')
  .refine((v) => Number(v) > 0, 'Tiene que ser mayor que cero')
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Elige una fecha')
const currencyCode = z.string().trim().toUpperCase().length(3, 'Elige una moneda')
/** Ruta de un comprobante ya subido. La base comprueba que sea del negocio y de la carpeta correcta. */
const receiptPath = optionalText(200)
/** Parámetros de lista: una fecha mal escrita en la URL se ignora. */
const urlDay = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .optional()
  .catch(undefined)
const listPage = z.coerce.number().int().min(1).max(10_000).catch(1)
const listSize = z.coerce
  .number()
  .refine((n) => [10, 25, 50].includes(n))
  .catch(25)

export const reasonSchema = z.string().trim().min(3, 'Escribe el motivo').max(500, 'Máximo 500 caracteres')

export const allocationInputSchema = z.object({
  invoice_id: z.uuid(),
  amount: amountText,
  /** Tasa registrada (cualquiera de los dos sentidos) o tasa manual con su moneda base. */
  exchange_rate_id: optionalId,
  rate: optionalDecimal,
  rate_base: z
    .string()
    .trim()
    .toUpperCase()
    .nullish()
    .transform((v) => (v ? v : null)),
})

export const paymentSchema = z.object({
  client_id: z.uuid('Elige un cliente'),
  currency: currencyCode,
  amount: amountText,
  payment_date: day,
  method_id: optionalId,
  reference: optionalText(120),
  notes: optionalText(2000),
  receipt_path: receiptPath,
  allocations: z.array(allocationInputSchema).max(50, 'Como máximo 50 facturas por cobro'),
})

export type PaymentInput = z.input<typeof paymentSchema>
export type AllocationInput = z.input<typeof allocationInputSchema>

export const PAYMENT_METHOD_KINDS = ['bank_transfer', 'cash', 'paypal', 'binance', 'card', 'other'] as const

export const paymentMethodSchema = z.object({
  name: text(80).min(1, 'Ponle un nombre'),
  kind: z.enum(PAYMENT_METHOD_KINDS),
  active: z.boolean(),
})

export type PaymentMethodInput = z.input<typeof paymentMethodSchema>

export const paymentListParamsSchema = z.object({
  q: z.string().trim().max(100).catch(''),
  estado: z.enum(['all', 'confirmed', 'unallocated', 'void']).catch('all'),
  desde: urlDay,
  hasta: urlDay,
  pagina: listPage,
  por: listSize,
})

export const COST_TYPES = ['direct', 'general'] as const

export const expenseSchema = z
  .object({
    description: text(200).min(1, 'Describe el gasto'),
    category_id: z.uuid('Elige una categoría'),
    cost_type: z.enum(COST_TYPES),
    vendor_id: optionalId,
    client_id: optionalId,
    currency: currencyCode,
    amount: amountText,
    expense_date: day,
    due_date: optionalDay,
    notes: optionalText(2000),
    receipt_path: receiptPath,
  })
  .refine((v) => !v.due_date || v.due_date >= v.expense_date, {
    path: ['due_date'],
    message: 'El vencimiento no puede ser anterior a la fecha del gasto',
  })

export type ExpenseInput = z.input<typeof expenseSchema>

export const disbursementSchema = z.object({
  amount: amountText,
  /** Sin moneda = la del gasto. En otra, hace falta una tasa registrada o escrita; lo decide la base. */
  currency: z
    .string()
    .regex(/^[A-Z]{3}$/)
    .nullish(),
  exchange_rate_id: optionalId,
  rate: optionalDecimal,
  rate_base: z
    .string()
    .regex(/^[A-Z]{3}$/)
    .nullish(),
  payment_date: day,
  method_id: optionalId,
  reference: optionalText(120),
  receipt_path: receiptPath,
})

export type DisbursementInput = z.input<typeof disbursementSchema>

/** Comisión de un cobro (D-031): la moneda, la fecha y la categoría las pone la base. */
export const feeSchema = z.object({
  description: text(200).min(1, 'Describe la comisión'),
  amount: amountText,
  paid: z.boolean(),
})

export type FeeInput = z.input<typeof feeSchema>

export const vendorSchema = z.object({
  name: text(160).min(1, 'Ponle un nombre'),
  tax_id: optionalText(40),
  email: optionalEmail.refine((v) => !v || v.length <= 200, 'Máximo 200 caracteres'),
  phone: optionalText(40),
  notes: optionalText(2000),
  active: z.boolean(),
})

export type VendorInput = z.input<typeof vendorSchema>

export const expenseCategorySchema = z.object({
  name: text(80).min(1, 'Ponle un nombre'),
  cost_type: z.enum(COST_TYPES),
  active: z.boolean(),
})

export type ExpenseCategoryInput = z.input<typeof expenseCategorySchema>

export const RECURRENCE_FREQUENCIES = ['weekly', 'monthly', 'quarterly', 'yearly'] as const

export const recurringExpenseSchema = z
  .object({
    description: text(200).min(1, 'Describe el gasto'),
    category_id: z.uuid('Elige una categoría'),
    cost_type: z.enum(COST_TYPES),
    vendor_id: optionalId,
    client_id: optionalId,
    currency: currencyCode,
    amount: amountText,
    frequency: z.enum(RECURRENCE_FREQUENCIES),
    next_run_date: day,
    end_date: optionalDay,
    status: z.enum(['active', 'paused']),
    notes: optionalText(2000),
  })
  .refine((v) => !v.end_date || v.end_date >= v.next_run_date, {
    path: ['end_date'],
    message: 'La fecha final no puede ser anterior a la próxima fecha',
  })

export type RecurringExpenseInput = z.input<typeof recurringExpenseSchema>

export const auditListParamsSchema = z.object({
  negocio: z.uuid().optional().catch(undefined),
  sobre: z
    .string()
    .regex(/^[a-z_]{3,40}$/)
    .optional()
    .catch(undefined),
  accion: z.enum(['insert', 'update', 'delete', 'void', 'reverse', 'accept', 'revoke']).optional().catch(undefined),
  desde: urlDay,
  hasta: urlDay,
  pagina: listPage,
  por: listSize,
})

export const expenseListParamsSchema = z.object({
  q: z.string().trim().max(100).catch(''),
  estado: z.enum(['all', 'pending', 'partial', 'paid', 'unpaid', 'review', 'void']).catch('all'),
  categoria: z.uuid().optional().catch(undefined),
  proveedor: z.uuid().optional().catch(undefined),
  tipo: z.enum(COST_TYPES).optional().catch(undefined),
  desde: urlDay,
  hasta: urlDay,
  pagina: listPage,
  por: listSize,
})

// ───────────────────────── compartir facturas (D-093)

export const loggedActivitySchema = z.object({
  kind: z.enum(['pdf_downloaded', 'png_downloaded', 'message_copied', 'whatsapp_opened', 'mail_opened', 'file_shared']),
  channel: z.enum(['whatsapp', 'email']).nullish(),
  recipient: z.string().trim().max(254).nullish(),
})

/** Un mensaje ya escrito: no puede llevar variables sin rellenar. */
const finalText = (max: number, empty: string) =>
  z
    .string()
    .transform((v) => v.replace(/\r\n?/g, '\n').trim())
    .pipe(
      z
        .string()
        .min(1, empty)
        .max(max, `Hasta ${max} caracteres`)
        .refine((v) => !hasVariables(v), 'Queda una variable {{…}} sin rellenar'),
    )

export const emailMessageSchema = z.object({
  to: emailSchema,
  subject: finalText(MESSAGE_LIMITS.email_subject, 'Escribe el asunto').refine(
    (v) => !v.includes('\n'),
    'En una línea',
  ),
  message: finalText(MESSAGE_LIMITS.email_body, 'Escribe el mensaje'),
  again: z.boolean().default(false),
})

const template = (field: MessageField) =>
  z
    .string()
    .transform((v) => v.replace(/\r\n?/g, '\n').trim())
    .pipe(
      z
        .string()
        .min(1, 'Escribe el texto o restaura el original')
        .max(MESSAGE_LIMITS[field], `Hasta ${MESSAGE_LIMITS[field]} caracteres`)
        .superRefine((v, ctx) => {
          const problem = templateProblem(v)
          if (problem) ctx.addIssue({ code: 'custom', message: problem })
        }),
    )

export const invoiceMessagesSchema = z.object({
  whatsapp: template('whatsapp'),
  email_subject: template('email_subject').refine((v) => !v.includes('\n'), 'En una línea'),
  email_body: template('email_body'),
})
