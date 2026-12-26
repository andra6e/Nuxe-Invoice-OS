import 'server-only'
import { cache } from 'react'
import { createClient } from '@/lib/supabase/server'
import type {
  AuditPage,
  Analytics,
  ClientAccess,
  ClientBilling,
  ClientDetail,
  ClientPage,
  Currency,
  DeliverablePage,
  ExchangeRate,
  ExpenseCategoryRow,
  ExpenseDetail,
  ExpenseOptions,
  ExpensePage,
  FxReport,
  ImportListItem,
  ImportReport,
  InvoiceDetail,
  InvoiceOptions,
  InvoicePage,
  MembersPayload,
  OpenInvoice,
  PaymentDetail,
  PaymentMethodRow,
  PaymentOptions,
  PaymentPage,
  RecurringExpense,
  ReportRows,
  ServiceCatalog,
  TaxRate,
  Vendor,
} from './types'

export const getActiveCurrencies = cache(async (): Promise<Currency[]> => {
  const supabase = await createClient()
  const { data, error } = await supabase.from('currencies').select('*').eq('active', true).order('sort_order')
  if (error) throw new Error(`No se pudieron cargar las monedas: ${error.message}`)
  return data
})

export async function getExchangeRates(orgId: string): Promise<ExchangeRate[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('exchange_rates')
    .select('*')
    .eq('organization_id', orgId)
    .order('effective_date', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(200)
  if (error) throw new Error(`No se pudieron cargar las tasas: ${error.message}`)
  return data as ExchangeRate[]
}

export async function getMembers(orgId: string): Promise<MembersPayload> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('list_members', { p_org: orgId })
  if (error) throw new Error(`No se pudo cargar el equipo: ${error.message}`)
  return data as unknown as MembersPayload
}

/** Quién entra al portal de un cliente. Requiere `members.manage`. */
export async function getClientAccess(clientId: string): Promise<ClientAccess> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('list_client_access', { p_client: clientId })
  if (error) throw new Error(`No se pudo cargar el acceso al portal: ${error.message}`)
  return data as unknown as ClientAccess
}

export type ClientListQuery = {
  organizationId: string
  businessId?: string | null
  q?: string
  clientType?: string
  status?: 'active' | 'archived' | 'all'
  agencyId?: string
  sort?: 'name' | 'recent'
  page?: number
  pageSize?: number
}

/** Lista paginada y filtrada en la base (list_clients). */
export async function listClients(query: ClientListQuery): Promise<ClientPage> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('list_clients', {
    p: {
      organization_id: query.organizationId,
      business_id: query.businessId ?? null,
      q: query.q || null,
      client_type: query.clientType ?? null,
      status: query.status ?? 'active',
      agency_id: query.agencyId ?? null,
      sort: query.sort ?? 'name',
      page: query.page ?? 1,
      page_size: query.pageSize ?? 25,
    },
  })
  if (error) throw new Error(`No se pudieron cargar los clientes: ${error.message}`)
  return data as unknown as ClientPage
}

/** Ficha del cliente, o null si no existe o el usuario no tiene acceso (misma respuesta en ambos casos). */
export async function getClient(id: string): Promise<ClientDetail | null> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('get_client', { p_id: id })
  if (error) {
    if (error.code === '42501' || error.code === '22P02') return null
    throw new Error(`No se pudo cargar el cliente: ${error.message}`)
  }
  return data as unknown as ClientDetail
}

/** Condiciones de pago y contrato de un cliente en cada negocio donde el usuario ve su ficha completa. */
export async function getClientBilling(clientId: string): Promise<ClientBilling[]> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('get_client_billing', { p_client: clientId })
  if (error) throw new Error(`No se pudieron cargar las condiciones del cliente: ${error.message}`)
  return data as unknown as ClientBilling[]
}

export async function listServices(businessId: string): Promise<ServiceCatalog> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('list_services', { p: { business_id: businessId, status: 'all' } })
  if (error) throw new Error(`No se pudo cargar el catálogo: ${error.message}`)
  return data as unknown as ServiceCatalog
}

export type InvoiceListQuery = {
  organizationId: string
  businessId?: string | null
  clientId?: string
  endClientId?: string
  status?: 'all' | 'draft' | 'pending' | 'overdue' | 'paid' | 'void'
  q?: string
  page?: number
  pageSize?: number
}

export async function listInvoices(query: InvoiceListQuery): Promise<InvoicePage> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('list_invoices', {
    p: {
      organization_id: query.organizationId,
      business_id: query.businessId ?? null,
      client_id: query.clientId ?? null,
      end_client_id: query.endClientId ?? null,
      status: query.status ?? 'all',
      q: query.q || null,
      page: query.page ?? 1,
      page_size: query.pageSize ?? 25,
    },
  })
  if (error) throw new Error(`No se pudieron cargar las facturas: ${error.message}`)
  return data as unknown as InvoicePage
}

/** La factura, o null si no existe o el usuario no tiene acceso (misma respuesta en ambos casos). */
export async function getInvoice(id: string): Promise<InvoiceDetail | null> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('get_invoice', { p_id: id })
  if (error) {
    if (error.code === '42501' || error.code === '22P02') return null
    throw new Error(`No se pudo cargar la factura: ${error.message}`)
  }
  return data as unknown as InvoiceDetail
}

export async function getInvoiceOptions(businessId: string): Promise<InvoiceOptions> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('get_invoice_options', { p_business: businessId })
  if (error) throw new Error(`No se pudo preparar el editor: ${error.message}`)
  return data as unknown as InvoiceOptions
}

export async function listDeliverables(query: {
  organizationId: string
  businessId?: string | null
  q?: string
  page?: number
  pageSize?: number
}): Promise<DeliverablePage> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('list_deliverables', {
    p: {
      organization_id: query.organizationId,
      business_id: query.businessId ?? null,
      q: query.q || null,
      page: query.page ?? 1,
      page_size: query.pageSize ?? 25,
    },
  })
  if (error) throw new Error(`No se pudieron cargar los entregables: ${error.message}`)
  return data as unknown as DeliverablePage
}

/** Impuestos y próximo número de un negocio (para sus ajustes). RLS decide quién los ve. */
export async function getBillingSettings(businessId: string): Promise<{ taxRates: TaxRate[]; nextNumber: number }> {
  const supabase = await createClient()
  const [rates, sequence] = await Promise.all([
    supabase.from('tax_rates').select('id, name, rate, active').eq('business_id', businessId).order('name'),
    supabase.from('invoice_sequences').select('next_number').eq('business_id', businessId).maybeSingle(),
  ])
  if (rates.error) throw new Error(`No se pudieron cargar los impuestos: ${rates.error.message}`)
  if (sequence.error) throw new Error(`No se pudo cargar la numeración: ${sequence.error.message}`)
  return {
    taxRates: rates.data.map((r) => ({ ...r, rate: String(Number(r.rate)) })),
    nextNumber: sequence.data?.next_number ?? 1,
  }
}

/** Un error de acceso (o un id mal formado) responde igual que si no existiera. */
const hidden = (code: string | undefined) => code === '42501' || code === '22P02'

// ───────────────────────── cobros (Fase 4)

export type PaymentListQuery = {
  organizationId: string
  businessId?: string | null
  clientId?: string
  status?: 'all' | 'confirmed' | 'unallocated' | 'void'
  q?: string
  from?: string
  to?: string
  page?: number
  pageSize?: number
}

export async function listPayments(query: PaymentListQuery): Promise<PaymentPage> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('list_payments', {
    p: {
      organization_id: query.organizationId,
      business_id: query.businessId ?? null,
      client_id: query.clientId ?? null,
      status: query.status ?? 'all',
      q: query.q || null,
      from: query.from ?? null,
      to: query.to ?? null,
      page: query.page ?? 1,
      page_size: query.pageSize ?? 25,
    },
  })
  if (error) throw new Error(`No se pudieron cargar los cobros: ${error.message}`)
  return data as unknown as PaymentPage
}

export async function getPayment(id: string): Promise<PaymentDetail | null> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('get_payment', { p_id: id })
  if (error) {
    if (hidden(error.code)) return null
    throw new Error(`No se pudo cargar el cobro: ${error.message}`)
  }
  return data as unknown as PaymentDetail
}

/** null si la persona no puede registrar ni asignar cobros en ese negocio. */
export async function getPaymentOptions(businessId: string): Promise<PaymentOptions | null> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('get_payment_options', { p_business: businessId })
  if (error) {
    if (hidden(error.code)) return null
    throw new Error(`No se pudo preparar el formulario: ${error.message}`)
  }
  return data as unknown as PaymentOptions
}

export async function listOpenInvoices(businessId: string, clientId: string): Promise<OpenInvoice[]> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('list_open_invoices', {
    p: { business_id: businessId, client_id: clientId },
  })
  if (error) {
    if (hidden(error.code)) return []
    throw new Error(`No se pudieron cargar las facturas pendientes: ${error.message}`)
  }
  return data as unknown as OpenInvoice[]
}

/** Métodos de cobro de un negocio, también los inactivos (para sus ajustes). RLS decide quién los ve. */
export async function getPaymentMethods(businessId: string): Promise<PaymentMethodRow[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('payment_methods')
    .select('id, name, kind, active, sort_order')
    .eq('business_id', businessId)
    .order('sort_order')
    .order('name')
  if (error) throw new Error(`No se pudieron cargar los métodos de cobro: ${error.message}`)
  return data as PaymentMethodRow[]
}

// ───────────────────────── gastos (Fase 5)

export type ExpenseListQuery = {
  organizationId: string
  businessId?: string | null
  status?: 'all' | 'pending' | 'partial' | 'paid' | 'unpaid' | 'review' | 'void'
  categoryId?: string
  vendorId?: string
  costType?: 'direct' | 'general'
  q?: string
  from?: string
  to?: string
  page?: number
  pageSize?: number
}

export async function listExpenses(query: ExpenseListQuery): Promise<ExpensePage> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('list_expenses', {
    p: {
      organization_id: query.organizationId,
      business_id: query.businessId ?? null,
      status: query.status ?? 'all',
      category_id: query.categoryId ?? null,
      vendor_id: query.vendorId ?? null,
      cost_type: query.costType ?? null,
      q: query.q || null,
      from: query.from ?? null,
      to: query.to ?? null,
      page: query.page ?? 1,
      page_size: query.pageSize ?? 25,
    },
  })
  if (error) throw new Error(`No se pudieron cargar los gastos: ${error.message}`)
  return data as unknown as ExpensePage
}

export async function getExpense(id: string): Promise<ExpenseDetail | null> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('get_expense', { p_id: id })
  if (error) {
    if (hidden(error.code)) return null
    throw new Error(`No se pudo cargar el gasto: ${error.message}`)
  }
  return data as unknown as ExpenseDetail
}

export async function getExpenseOptions(businessId: string): Promise<ExpenseOptions | null> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('get_expense_options', { p_business: businessId })
  if (error) {
    if (hidden(error.code)) return null
    throw new Error(`No se pudo preparar el formulario: ${error.message}`)
  }
  return data as unknown as ExpenseOptions
}

export async function listRecurringExpenses(organizationId: string, businessId?: string | null) {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('list_recurring_expenses', {
    p: { organization_id: organizationId, business_id: businessId ?? null },
  })
  if (error) throw new Error(`No se pudieron cargar las recurrencias: ${error.message}`)
  return data as unknown as RecurringExpense[]
}

/** Proveedores de los negocios indicados, también los inactivos. RLS (expenses.read) decide cuáles se ven. */
export async function listVendors(businessIds: string[]): Promise<Vendor[]> {
  if (businessIds.length === 0) return []
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('vendors')
    .select('id, business_id, name, tax_id, email, phone, notes, active')
    .in('business_id', businessIds)
    .order('name')
  if (error) throw new Error(`No se pudieron cargar los proveedores: ${error.message}`)
  return data
}

/** Categorías de gasto de un negocio, también las inactivas (para sus ajustes). */
export async function getExpenseCategories(businessId: string): Promise<ExpenseCategoryRow[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('expense_categories')
    .select('id, name, cost_type, system_key, active, sort_order')
    .eq('business_id', businessId)
    .order('sort_order')
    .order('name')
  if (error) throw new Error(`No se pudieron cargar las categorías: ${error.message}`)
  return data as ExpenseCategoryRow[]
}

// ───────────────────────── monedas (Fase 6)

export type ReportQuery = {
  organizationId: string
  businessId?: string | null
  from: string | null
  to: string | null
  currency: string
}

export async function getFxReport(q: ReportQuery): Promise<FxReport> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('get_fx_report', {
    p: {
      organization_id: q.organizationId,
      business_id: q.businessId ?? null,
      from: q.from,
      to: q.to,
      currency: q.currency,
    },
  })
  if (error) throw new Error(`No se pudo cargar el reporte de monedas: ${error.message}`)
  return data as unknown as FxReport
}

// ───────────────────────── analítica (Fase 7)

export type AnalyticsSection =
  'metrics' | 'series' | 'categories' | 'businesses' | 'clients' | 'services' | 'open' | 'collection' | 'recent'

export async function getAnalytics(args: Record<string, unknown>, sections: AnalyticsSection[]): Promise<Analytics> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('get_analytics', { p: { ...args, sections } as never })
  if (error) throw new Error(`No se pudo cargar el reporte: ${error.message}`)
  return data as unknown as Analytics
}

/** Operaciones que componen una cifra. null si no tiene permiso. */
export async function getReportRows(args: Record<string, unknown>): Promise<ReportRows | null> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('get_report_rows', { p: args as never })
  if (error) {
    if (hidden(error.code)) return null
    throw new Error(`No se pudo cargar el detalle: ${error.message}`)
  }
  return data as unknown as ReportRows
}

// ───────────────────────── puesta en marcha (Resumen)

export type SetupStep = { label: string; detail: string; href: string; done: boolean }

export async function getSetupSteps(
  orgId: string,
  businesses: { payment_instructions: unknown[] }[],
): Promise<SetupStep[]> {
  const supabase = await createClient()
  const [rates, members] = await Promise.all([
    supabase.from('exchange_rates').select('id', { count: 'exact', head: true }).eq('organization_id', orgId),
    supabase.from('memberships').select('id', { count: 'exact', head: true }).eq('organization_id', orgId),
  ])
  return [
    {
      label: 'Crear los negocios',
      detail: 'Prefijo, moneda y plazo de pago',
      href: '/businesses',
      done: businesses.length > 0,
    },
    {
      label: 'Agregar métodos de pago',
      detail: 'Cuentas que verán tus clientes en la factura',
      href: '/businesses',
      done: businesses.some((b) => b.payment_instructions.length > 0),
    },
    {
      label: 'Registrar la tasa USD → HNL',
      detail: 'Para convertir lo que se cobre en lempiras',
      href: '/settings/currencies',
      done: (rates.count ?? 0) > 0,
    },
    {
      label: 'Invitar al equipo',
      detail: 'Finanzas o Equipo, por negocio',
      href: '/settings/members',
      done: (members.count ?? 0) > 1,
    },
  ]
}

// ───────────────────────── auditoría (Fase 9)

export async function listAuditLogs(query: {
  organizationId: string
  businessId?: string
  entityType?: string
  action?: string
  from?: string
  to?: string
  page: number
  pageSize: number
}): Promise<AuditPage> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('list_audit_logs', {
    p: {
      organization_id: query.organizationId,
      business_id: query.businessId ?? null,
      entity_type: query.entityType ?? null,
      action: query.action ?? null,
      from: query.from ?? null,
      to: query.to ?? null,
      page: query.page,
      page_size: query.pageSize,
    },
  })
  if (error) throw new Error(`No se pudo cargar la auditoría: ${error.message}`)
  return data as unknown as AuditPage
}

// ───────────────────────── importación (Fase 10)

export async function listImports(orgId: string): Promise<ImportListItem[]> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('list_imports', { p_org: orgId })
  if (error) throw new Error(`No se pudieron cargar las importaciones: ${error.message}`)
  return data as unknown as ImportListItem[]
}

export async function getImport(id: string): Promise<ImportReport | null> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('get_import', { p_id: id })
  return error ? null : (data as unknown as ImportReport)
}
