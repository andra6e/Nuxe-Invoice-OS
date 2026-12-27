import type { ImportKind, ImportSource } from '@/lib/import'
import type { Basis, OpKind, RowKind } from '@/lib/analytics'
import type { InvoiceDocument } from '@/lib/invoice-document'
import type { InvoiceMessages } from '@/lib/invoice-messages'
import type { ClientStatus, ClientType, ServiceCategory, ServiceUnit } from '@/lib/catalog'
import type { RoleKey } from '@/lib/permissions'

export type PaymentInstruction = { title: string; lines: string[] }

export type Business = {
  id: string
  organization_id: string
  name: string
  slug: string
  kind: string
  legal_name: string | null
  tax_id: string | null
  address: string | null
  email: string | null
  phone: string | null
  accent: string
  base_currency: string
  invoice_prefix: string
  default_due_days: number
  default_terms: string | null
  payment_instructions: PaymentInstruction[]
  active: boolean
  /** Mensajes de factura que el negocio cambió. */
  messages: InvoiceMessages
  permissions: string[]
}

export type Organization = {
  id: string
  name: string
  role: RoleKey
  reporting_currency: string
  timezone: string
  revenue_recognition: 'service_period' | 'issue_date'
  today: string
  permissions: string[]
}

export type Profile = {
  full_name: string | null
  locale: string
  timezone: string | null
  theme: 'dark' | 'light' | 'system'
}

export type Me = {
  user_id: string
  email: string
  profile: Profile
  organizations: Organization[]
  businesses: Business[]
  /** La cuenta ve facturas como cliente (Portal), sin pertenecer al equipo. */
  portal: boolean
}

export type Member = {
  user_id: string
  email: string
  full_name: string | null
  role: RoleKey
  status: 'active' | 'suspended'
  since: string
  businesses: {
    business_id: string
    name: string
    role: 'finance_manager' | 'team_member'
    extra_permissions: string[]
    status: string
  }[]
}

export type Invitation = {
  id: string
  email: string
  role: 'finance_manager' | 'team_member'
  expires_at: string
  created_at: string
  status: 'pending' | 'accepted' | 'revoked' | 'expired'
  businesses: string[]
}

export type MembersPayload = {
  members: Member[]
  invitations: Invitation[]
  grantable_permissions: { key: string; description: string }[]
}

export type InvitationPreview = {
  organization: string
  email: string
  role: string
  expires_at: string
  user_exists: boolean
  businesses: string[]
  /** En una invitación al portal: el cliente cuyas facturas verá. */
  client: string | null
  status: 'pending' | 'accepted' | 'revoked' | 'expired'
}

export type ExchangeRate = {
  id: string
  organization_id: string
  base: string
  quote: string
  rate: number
  effective_date: string
  source: string
  overrides_id: string | null
  note: string | null
  created_at: string
  created_by: string | null
}

export type Currency = {
  code: string
  name: string
  symbol: string
  decimal_places: number
  active: boolean
  sort_order: number
}

// ───────────────────────── clientes y servicios

export type ClientBusiness = { id: string; name: string; accent: string }

/** Lo que devuelven list_clients y get_client. Los datos de contacto solo llegan con `full`. */
export type Client = {
  id: string
  organization_id: string
  name: string
  client_type: ClientType
  status: ClientStatus
  created_at: string
  updated_at: string
  full: boolean
  businesses: ClientBusiness[]
  end_client_count: number
  agency_count: number
  email?: string | null
  phone?: string | null
  country?: string | null
  address?: string | null
  tax_id?: string | null
  notes?: string | null
}

export type ClientLink = {
  id: string
  name: string
  client_type?: ClientType
  client_status: ClientStatus
  link_status: 'active' | 'inactive'
  linked_at: string
}

export type ClientDetail = Client & { can_edit: boolean; agencies: ClientLink[]; end_clients: ClientLink[] }

export type ClientPage = { items: Client[]; total: number; page: number; page_size: number }

/** El precio sugerido y su moneda solo llegan con services.read. */
export type Service = {
  id: string
  business_id: string
  name: string
  category: ServiceCategory
  unit: ServiceUnit
  description: string | null
  active: boolean
  /** Recoge en los reportes las líneas sin servicio del catálogo. Uno por negocio. */
  is_default: boolean
  sort_order: number
  updated_at: string
  default_price?: number | null
  currency?: string
}

export type ServiceCatalog = { business_id: string; prices: boolean; can_edit: boolean; items: Service[] }

// ───────────────────────── facturas

export type InvoiceStatus = 'draft' | 'issued' | 'void'

export type InvoiceListItem = {
  id: string
  business_id: string
  client_id: string
  client_name: string
  number: string | null
  status: InvoiceStatus
  overdue: boolean
  issue_date: string | null
  due_date: string | null
  service_period_start: string | null
  service_period_end: string | null
  currency: string
  total: string
  paid: string
  balance: string
  /** Mes (YYYY-MM) de la fecha elegida para agrupar, o «none». */
  month: string
}

/** Lo que cambia en una fila después de editarla sin abrirla. */
export type InvoicePatch = Pick<
  InvoiceListItem,
  'id' | 'number' | 'status' | 'overdue' | 'issue_date' | 'due_date' | 'total' | 'paid' | 'balance'
>

/** Facturado (emitidas), borradores aparte, cobrado de esas facturas y saldo, en una moneda. */
export type InvoiceTotals = {
  currency: string
  issued: string
  drafts: string
  draft_count: number
  paid: string
  balance: string
}
export type InvoiceMonth = { month: string; count: number; totals: InvoiceTotals[] }

export type InvoicePage = {
  items: InvoiceListItem[]
  total: number
  page: number
  page_size: number
  /** Por cobrar y vencido hoy, sin filtros de período ni estado; una fila por moneda. */
  summary: { currency: string; receivable: string; overdue: string }[]
  totals: (InvoiceTotals & { count: number })[]
  /** Solo con agrupación: todos los meses del filtro, aunque la página no traiga sus facturas. */
  months: InvoiceMonth[]
}

export type PublicLink = {
  id: string
  created_at: string
  expires_at: string
  revoked_at: string | null
  last_accessed_at: string | null
  access_count: number
  active: boolean
}

export type InvoiceDraftItem = {
  end_client_id: string | null
  end_client_name: string | null
  service_id: string | null
  item_type: 'service' | 'expense_reimbursement' | 'other'
  description: string
  quantity: string
  unit_price: string
  line_discount: string
  drive_url: string | null
  notes: string | null
  service_period_start: string | null
  service_period_end: string | null
}

export type InvoiceDetail = {
  id: string
  organization_id: string
  business_id: string
  client_id: string
  status: InvoiceStatus
  version: number
  snapshot_id: string | null
  number: string | null
  currency: string
  issue_date: string | null
  due_date: string | null
  service_period_start: string | null
  service_period_end: string | null
  invoice_discount: string
  total: string
  paid: string
  balance: string
  overdue: boolean
  contract_number: string | null
  notes: string | null
  terms: string | null
  internal_notes: string | null
  created_at: string
  issued_at: string | null
  voided_at: string | null
  void_reason: string | null
  items: InvoiceDraftItem[]
  tax_rate_ids: string[]
  document: InvoiceDocument
  links: PublicLink[]
  /** Cobros aplicados (activos y revertidos). Vacío si no se pueden ver los pagos. */
  allocations: InvoiceAllocation[]
  /** Cambios hechos después de emitirla, del más reciente al más antiguo. */
  revisions: { at: string; before: string; total: string }[]
  can: {
    edit: boolean
    delete: boolean
    issue: boolean
    void: boolean
    share: boolean
    download: boolean
    record_payment: boolean
    reverse_allocation: boolean
  }
}

export type ActivityKind =
  'pdf_downloaded' | 'png_downloaded' | 'message_copied' | 'whatsapp_opened' | 'mail_opened' | 'file_shared' | 'email'

/** Lo que se hizo con la factura al compartirla. Solo `email` + `sent` es un envío confirmado por el proveedor. */
export type InvoiceActivity = {
  id: string
  kind: ActivityKind
  channel: 'whatsapp' | 'email' | null
  recipient: string | null
  status: 'done' | 'sending' | 'sent' | 'failed' | 'unknown'
  provider_id: string | null
  error: string | null
  at: string
  by: string | null
}

export type TaxRate = { id: string; name: string; rate: string; active: boolean }

export type InvoiceClientOption = {
  id: string
  name: string
  client_type: ClientType
  status: ClientStatus
  email: string | null
  phone: string | null
  address: string | null
  tax_id: string | null
  country: string | null
  /** Pactados con este cliente en este negocio. */
  payment_terms: string | null
  contract_number: string | null
  end_clients: { id: string; name: string }[]
}

export type ClientBilling = {
  business_id: string
  business_name: string
  accent: string
  payment_terms: string | null
  contract_number: string | null
  default_terms: string | null
  can_edit: boolean
}

export type InvoiceServiceOption = {
  id: string
  name: string
  category: ServiceCategory
  unit: ServiceUnit
  active: boolean
  default_price: string | null
  currency: string
}

export type InvoiceOptions = {
  business: {
    id: string
    name: string
    active: boolean
    base_currency: string
    default_due_days: number
    default_terms: string | null
    accent: string
    legal_name: string | null
    tax_id: string | null
    address: string | null
    email: string | null
    phone: string | null
    payment_instructions: PaymentInstruction[]
  }
  today: string
  next_number: string
  currencies: { code: string; name: string; decimals: number }[]
  clients: InvoiceClientOption[]
  services: InvoiceServiceOption[]
  tax_rates: TaxRate[]
}

export type Deliverable = {
  id: string
  business_id: string
  invoice_id: string
  invoice_number: string | null
  status: InvoiceStatus
  service_period_start: string | null
  service_period_end: string | null
  client_name: string
  end_client_name: string | null
  service_name: string | null
  description: string
  quantity: string
  unit: ServiceUnit | null
  drive_url: string | null
}

export type DeliverablePage = { items: Deliverable[]; total: number; page: number; page_size: number }

// ───────────────────────── Fase 4 · Cobros

export type PaymentMethodKind = 'bank_transfer' | 'cash' | 'paypal' | 'binance' | 'card' | 'other'
export type PaymentMethod = { id: string; name: string; kind: PaymentMethodKind }
export type PaymentMethodRow = PaymentMethod & { active: boolean; sort_order: number }
export type CurrencyOption = { code: string; name: string; symbol: string; decimals: number }

export type RateOption = {
  id: string
  base: string
  quote: string
  rate: string
  effective_date: string
  source: string
}

export type PaymentOptions = {
  business: {
    id: string
    name: string
    slug: string
    base_currency: string
    organization_id: string
    active: boolean
  }
  today: string
  currencies: CurrencyOption[]
  methods: PaymentMethod[]
  clients: { id: string; name: string; client_type: ClientType }[]
  /** Tasas vigentes, de la más reciente a la más antigua (vacío sin fx.read). */
  rates: RateOption[]
  can: { allocate: boolean; manual_rate: boolean }
}

export type OpenInvoice = {
  id: string
  number: string
  currency: string
  issue_date: string
  /** null: factura importada sin vencimiento en el origen. */
  due_date: string | null
  total: string
  paid: string
  balance: string
  overdue: boolean
}

export type PaymentStatus = 'confirmed' | 'void'
export type AllocationStatus = 'active' | 'reversed'

export type PaymentListItem = {
  id: string
  business_id: string
  client_id: string
  client_name: string
  /** null: cobro importado sin fecha en el origen (D-068). */
  payment_date: string | null
  method_name: string | null
  reference: string | null
  currency: string
  amount: string
  allocated: string
  unallocated: string
  status: PaymentStatus
  invoices: string[]
}

export type PaymentPage = {
  items: PaymentListItem[]
  total: number
  page: number
  page_size: number
  /** Cobrado por fecha de cobro y lo que falta asignar, una fila por moneda (solo confirmados). */
  summary: { currency: string; received: string; unallocated: string; count: number }[]
}

export type PaymentAllocation = {
  id: string
  invoice_id: string
  invoice_number: string
  invoice_currency: string
  invoice_status: InvoiceStatus
  amount_from_payment: string
  amount_applied: string
  rate_used: string | null
  rate: { base: string; quote: string; rate: string; effective_date: string } | null
  status: AllocationStatus
  created_at: string
  reversed_at: string | null
  reverse_reason: string | null
}

export type PaymentDetail = {
  id: string
  organization_id: string
  business_id: string
  client_id: string
  client_name: string
  amount: string
  currency: string
  decimals: number
  allocated: string
  unallocated: string
  payment_date: string | null
  method_id: string | null
  method_name: string | null
  reference: string | null
  notes: string | null
  has_receipt: boolean
  status: PaymentStatus
  created_at: string
  voided_at: string | null
  void_reason: string | null
  allocations: PaymentAllocation[]
  /** Comisiones registradas como gasto (D-031). Vacío sin expenses.read. */
  fees: { id: string; description: string; amount: string; status: ExpenseStatus; state: ExpenseState }[]
  can: { allocate: boolean; reverse: boolean; void: boolean; record_fee: boolean }
}

export type InvoiceAllocation = {
  id: string
  payment_id: string
  payment_date: string | null
  method_name: string | null
  reference: string | null
  payment_currency: string
  amount_from_payment: string
  amount_applied: string
  rate_used: string | null
  status: AllocationStatus
  reversed_at: string | null
  reverse_reason: string | null
}

// ───────────────────────── Fase 5 · Gastos

export type CostType = 'direct' | 'general'
export type ExpenseStatus = 'pending_review' | 'active' | 'void'
/** Estado mostrado: review = por revisar; pending = sin pagos; partial; paid; void. */
export type ExpenseState = 'review' | 'pending' | 'partial' | 'paid' | 'void'
export type RecurrenceFrequency = 'weekly' | 'monthly' | 'quarterly' | 'yearly'

export type ExpenseCategory = { id: string; name: string; cost_type: CostType; system_key: string | null }
export type ExpenseCategoryRow = ExpenseCategory & { active: boolean; sort_order: number }

export type Vendor = {
  id: string
  business_id: string
  name: string
  tax_id: string | null
  email: string | null
  phone: string | null
  notes: string | null
  active: boolean
}

export type ExpenseOptions = {
  business: PaymentOptions['business']
  today: string
  currencies: CurrencyOption[]
  categories: ExpenseCategory[]
  vendors: { id: string; name: string }[]
  methods: PaymentMethod[]
  clients: { id: string; name: string }[]
  rates: RateOption[]
  can: { write: boolean; disburse: boolean; void: boolean; manual_rate: boolean }
}

export type ExpenseListItem = {
  id: string
  business_id: string
  description: string
  category_id: string
  category_name: string
  cost_type: CostType
  vendor_id: string | null
  vendor_name: string | null
  client_name: string | null
  expense_date: string
  due_date: string | null
  currency: string
  amount: string
  paid: string
  pending: string
  state: ExpenseState
  recurring: boolean
  fee: boolean
}

/** Un cambio del registro de auditoría. `actor` es null si lo hizo el sistema. */
export type AuditEntry = {
  id: number
  business_id: string | null
  action: string
  entity_type: string
  entity_id: string | null
  reason: string | null
  created_at: string
  actor: string | null
  label: string | null
  amount: string | null
  currency: string | null
  changes: { field: string; old: string | null; new: string | null }[]
}

export type AuditPage = { items: AuditEntry[]; total: number; page: number; page_size: number }

export type ExpensePage = {
  items: ExpenseListItem[]
  total: number
  page: number
  page_size: number
  /** Devengado (por fecha del gasto): gastos confirmados del filtro, por moneda. */
  summary: { currency: string; accrued: string; paid: string; pending: string; count: number }[]
  /** Caja (por fecha de pago): desembolsos confirmados del período, por moneda. */
  cash: { currency: string; paid: string; count: number }[]
  /** Recurrencias activas con gastos por generar. */
  recurring_due: number
}

export type Disbursement = {
  id: string
  /** Lo que salió de caja, en su moneda. */
  amount: string
  currency: string
  /** Lo que saldó del gasto, en la moneda del gasto. */
  amount_applied: string
  rate: { base: string; quote: string; rate: string; effective_date: string } | null
  payment_date: string
  method_name: string | null
  reference: string | null
  has_receipt: boolean
  status: PaymentStatus
  voided_at: string | null
  void_reason: string | null
}

export type ExpenseDetail = {
  id: string
  organization_id: string
  business_id: string
  description: string
  category_id: string
  category_name: string
  cost_type: CostType
  vendor_id: string | null
  vendor_name: string | null
  client_id: string | null
  client_name: string | null
  amount: string
  currency: string
  decimals: number
  paid: string
  pending: string
  expense_date: string
  due_date: string | null
  status: ExpenseStatus
  state: ExpenseState
  notes: string | null
  has_receipt: boolean
  recurrence_id: string | null
  related_payment_id: string | null
  created_at: string
  reviewed_at: string | null
  voided_at: string | null
  void_reason: string | null
  disbursements: Disbursement[]
  can: { edit: boolean; confirm: boolean; disburse: boolean; void: boolean; void_disbursement: boolean }
}

export type RecurringExpense = {
  id: string
  business_id: string
  description: string
  category_id: string
  category_name: string
  cost_type: CostType
  vendor_id: string | null
  vendor_name: string | null
  client_id: string | null
  amount: string
  currency: string
  frequency: RecurrenceFrequency
  next_run_date: string
  end_date: string | null
  status: 'active' | 'paused'
  notes: string | null
  due: boolean
  finished: boolean
  can_edit: boolean
}

// ───────────────────────── Fase 6 · Monedas

/** Reporte de get_fx_report: importes originales, conversión, tasas usadas y diferencias de cambio. */
export type FxReport = {
  currency: string
  decimals: number
  from: string | null
  to: string | null
  totals: {
    kind: OpKind
    currency: string
    count: number
    amount: string
    converted: string
    missing_count: number
    missing_amount: string
  }[]
  consolidated: Partial<Record<OpKind, { converted: string; missing: number }>>
  missing: { kind: OpKind; source_id: string; ref: string | null; date: string; currency: string; amount: string }[]
  rates: {
    currency: string
    kind: string
    rate: string
    rate_date: string
    operations: number
    last_used: string
    max_age_days: number
  }[]
  differences: {
    /** Positiva = a favor. */
    total: string
    count: number
    missing: number
    items: {
      kind: 'payment' | 'expense'
      source_id: string
      ref: string | null
      doc_date: string
      pay_date: string
      doc_currency: string
      doc_amount: string
      pay_currency: string
      pay_amount: string
      booked: string | null
      settled: string | null
      difference: string | null
    }[]
  }
}

// ───────────────────────── Fase 7 · Analítica

export type BasisMetrics = {
  income: string
  expense: string
  result: string
  /** Porcentajes con un decimal; null si no hay ingresos. */
  margin: string | null
  gross_margin: string | null
  income_count: number
  expense_count: number
  missing: number
}
export type PeriodMetrics = Record<Basis, BasisMetrics> & { no_period: number; ticket: string | null }
export type SeriesPoint = {
  month: string
  income: string
  expense: string
  net: string
  count: number
  missing: number
}
export type OpenSummary = {
  amount: string
  count: number
  missing: number
  overdue: string
  overdue_count: number
  buckets: { bucket: string; amount: string; count: number }[]
}

/** Respuesta de get_analytics: solo trae las secciones pedidas. */
export type Analytics = {
  currency: string
  decimals: number
  from: string | null
  to: string | null
  /** Fecha de los saldos. */
  at: string
  /** Cobros importados sin fecha: saldan su factura, pero no son caja de ningún período. */
  undated: { currency: string; count: number; amount: string }[]
  metrics: PeriodMetrics
  compare?: PeriodMetrics
  series: SeriesPoint[]
  categories: { id: string; name: string; cost_type: CostType; amount: string; share: string | null; count: number }[]
  businesses: {
    id: string
    name: string
    accent: string
    income: string
    expense: string
    result: string
    margin: string | null
  }[]
  clients: {
    id: string
    name: string
    client_type: ClientType
    income: string
    share: string | null
    direct_expense: string
    result: string
    count: number
    balance: string
  }[]
  /** No existe con base caja: un cobro no se reparte entre servicios. */
  services?: {
    name: string
    unit: ServiceUnit | null
    quantity: string
    amount: string
    share: string | null
    lines: number
  }[]
  open: { receivable: OpenSummary; payable: OpenSummary }
  collection: { count: number; days: string | null; weighted_days: string | null }
  recent: {
    kind: 'cash_in' | 'cash_out'
    source_id: string
    date: string
    ref: string | null
    business_id: string
    client_name: string | null
    category_name: string | null
    currency: string
    amount: string
    converted: string | null
  }[]
}

/** Lo trabajado en un período de servicio, por cliente: emitido (= «Ingresos») más borradores. */
export type Generated = {
  currency: string
  total: string
  issued: string
  drafts: string
  count: number
  draft_count: number
  missing: number
  previous: string | null
  clients: {
    id: string
    name: string
    amount: string
    drafts: string
    count: number
    share: string | null
    /** Agencias que pagan el trabajo, cuando se agrupa por cliente final. */
    via: string | null
    previous: string | null
  }[]
  /** Solo por período de servicio y por quien paga: generado (con borradores) − gastos devengados. */
  estimate?: {
    expense: string
    result: string
    margin: string | null
    previous_expense: string | null
    previous_result: string | null
  }
}

/** Un mes de la evolución: mismo criterio que los indicadores, con los borradores incluidos y también aparte. */
export type TrendPoint = SeriesPoint & { drafts: string; prev_income: string | null; prev_expense: string | null }

export type Movement = {
  kind: 'in' | 'out'
  id: string
  /** El cobro, o el gasto que se pagó. */
  source_id: string
  date: string | null
  business_id: string
  client: string | null
  vendor: string | null
  category: string | null
  method: string | null
  description: string | null
  reference: string | null
  invoices: { id: string; number: string; amount: string; currency: string }[]
  currency: string
  amount: string
  converted: string | null
  rate: string | null
  rate_date: string | null
  status: 'confirmed' | 'void'
  void_reason: string | null
}
export type MovementPage = {
  items: Movement[]
  total: number
  page: number
  page_size: number
  currency: string
  in: string
  out: string
  net: string
  missing: number
  undated: number
}

export type ExportKind = 'invoices' | 'lines' | 'payments' | 'allocations' | 'expenses' | 'movements'
export type ExportRows = {
  what: ExportKind
  currency: string
  capped: boolean
  rows: Record<string, string | number | boolean | null>[]
}

/** Un cliente con saldo pendiente. `amount` va en la moneda del reporte; cada factura, en la suya. */
export type Debtor = {
  id: string
  name: string
  amount: string
  missing: number
  days: number
  invoices: {
    id: string
    /** Nulo si falta enviarla. */
    number: string | null
    date: string
    due_date: string | null
    currency: string
    balance: string
    days: number
  }[]
}

export type ReportRows = {
  kind: RowKind
  currency: string
  at: string
  page: number
  page_size: number
  total: number
  converted: string
  missing: number
  by_currency: { currency: string; amount: string; count: number }[]
  rows: {
    kind: RowKind
    source_id: string
    date: string
    due_date: string | null
    business: string
    client: string | null
    category: string | null
    ref: string | null
    currency: string
    amount: string
    converted: string | null
    rate: string | null
    rate_date: string | null
    no_period: boolean
  }[]
}

// ───────────────────────── portal de clientes

/** Quién entra al portal de un cliente (solo lo ve el propietario). */
export type ClientAccess = {
  users: { user_id: string; email: string; full_name: string | null; status: 'active' | 'revoked'; since: string }[]
  invitations: { id: string; email: string; expires_at: string }[]
}

export type PortalInvoiceItem = {
  id: string
  number: string
  business: string
  accent: string
  client: string
  status: 'issued' | 'void'
  overdue: boolean
  issue_date: string
  due_date: string | null
  currency: string
  total: string
  paid: string
  balance: string
}

export type PortalInvoices = {
  organization: string
  clients: { id: string; name: string }[]
  /** Un renglón por negocio y moneda: nunca se suman entre sí. */
  summary: {
    business: string
    accent: string
    currency: string
    billed: string
    paid: string
    balance: string
    overdue: string
    pending_count: number
  }[]
  items: PortalInvoiceItem[]
  total: number
  page: number
  page_size: number
}

export type PortalPayments = {
  items: {
    invoice_id: string
    invoice_number: string
    business: string
    date: string
    amount: string
    currency: string
  }[]
  total: number
  page: number
  page_size: number
}

export type PortalInvoice = {
  id: string
  status: 'issued' | 'void'
  overdue: boolean
  paid: string
  balance: string
  document: InvoiceDocument
  payments: { date: string | null; amount: string }[]
}

// ───────────────────────── importación (Fase 10)

export type ImportCounts = Partial<Record<ImportKind, Partial<Record<'imported' | 'skipped' | 'failed', number>>>>

/** Lo que dice el origen (sin prefijo) frente a lo que quedó guardado (system_*). */
export type ReconciliationRow = {
  currency: string
  invoices: number
  system_invoices: number
  total: string
  system_total: string
  balance: string
  system_balance: string
}

export type ImportReport = {
  /** null: vista previa, no se guardó nada. */
  id: string | null
  organization_id: string
  business_id: string
  source: ImportSource
  label: string
  status: 'applied' | 'reverted'
  created_at: string
  created_by: string | null
  reverted_at: string | null
  revert_reason: string | null
  counts: ImportCounts
  next_number: number | null
  reconciliation: {
    clients: (ReconciliationRow & { client: string; paid: string; system_paid: string })[]
    months: (ReconciliationRow & { month: string })[]
    totals: (ReconciliationRow & { status: 'issued' | 'draft'; paid: string; system_paid: string })[]
    expenses: { currency: string; count: number; system_count: number; total: string; system_total: string }[]
    differences: {
      number: string | null
      client: string
      currency: string
      total: string
      system_total: string
      balance: string
      system_balance: string
    }[]
  }
  issues_total: number
  /** Las primeras 500, primero las que fallaron. */
  issues: {
    kind: ImportKind
    row: number
    ref: string | null
    outcome: 'imported' | 'skipped' | 'failed' | 'reverted'
    message: string | null
    entity_id: string | null
  }[]
}

export type ImportListItem = {
  id: string
  business_id: string
  source: ImportSource
  label: string
  status: 'applied' | 'reverted'
  created_at: string
  counts: ImportCounts
  differences: number
}
