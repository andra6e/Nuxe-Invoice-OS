/** Textos de la auditoría: tablas, acciones y campos con los nombres que usa la interfaz. */

export const AUDIT_ENTITY_LABEL: Record<string, string> = {
  invoices: 'Factura',
  invoice_sequences: 'Numeración',
  public_invoice_links: 'Enlace público',
  payments: 'Cobro',
  payment_allocations: 'Abono a factura',
  payment_methods: 'Método de pago',
  expenses: 'Gasto',
  expense_disbursements: 'Pago de gasto',
  expense_categories: 'Categoría de gasto',
  recurring_expenses: 'Gasto recurrente',
  vendors: 'Proveedor',
  clients: 'Cliente',
  business_clients: 'Cliente del negocio',
  agency_clients: 'Cliente de agencia',
  client_users: 'Acceso de cliente',
  services: 'Servicio',
  tax_rates: 'Impuesto',
  exchange_rates: 'Tipo de cambio',
  businesses: 'Negocio',
  organizations: 'Organización',
  memberships: 'Miembro',
  business_members: 'Permisos de miembro',
  invitations: 'Invitación',
  import_batches: 'Importación',
}

export const AUDIT_ACTION_LABEL: Record<string, string> = {
  insert: 'Creó',
  update: 'Editó',
  delete: 'Eliminó',
  void: 'Anuló',
  reverse: 'Revirtió',
  accept: 'Aceptó',
  revoke: 'Revocó',
}

const FIELD_LABEL: Record<string, string> = {
  name: 'Nombre',
  legal_name: 'Razón social',
  tax_id: 'RTN o identificación fiscal',
  address: 'Dirección',
  email: 'Correo',
  phone: 'Teléfono',
  country: 'País',
  accent: 'Color',
  active: 'Activo',
  status: 'Estado',
  access_status: 'Acceso',
  notes: 'Notas',
  internal_notes: 'Notas internas',
  description: 'Descripción',
  terms: 'Términos',
  invoice_number: 'Número',
  invoice_prefix: 'Prefijo',
  prefix: 'Prefijo',
  next_number: 'Siguiente número',
  issue_date: 'Emisión',
  due_date: 'Vencimiento',
  service_period_start: 'Inicio del servicio',
  service_period_end: 'Fin del servicio',
  subtotal: 'Subtotal',
  discount_total: 'Descuentos',
  invoice_discount: 'Descuento de la factura',
  tax_total: 'Impuestos',
  total: 'Total',
  amount: 'Importe',
  amount_applied: 'Aplicado',
  amount_from_payment: 'Tomado del cobro',
  currency: 'Moneda',
  payment_date: 'Fecha de pago',
  expense_date: 'Fecha del gasto',
  reference: 'Referencia',
  receipt_path: 'Comprobante',
  void_reason: 'Motivo',
  reverse_reason: 'Motivo',
  cost_type: 'Tipo de costo',
  default_price: 'Precio',
  category: 'Categoría',
  unit: 'Unidad',
  rate: 'Tasa',
  default_due_days: 'Días para pagar',
  default_terms: 'Términos por defecto',
  payment_instructions: 'Instrucciones de pago',
  base_currency: 'Moneda base',
  reporting_currency: 'Moneda de consolidación',
  timezone: 'Zona horaria',
  role_key: 'Rol',
  extra_permissions: 'Permisos adicionales',
  client_type: 'Tipo de cliente',
}

/** Valores que se guardan en inglés y se leen en la interfaz. */
const VALUE_LABEL: Record<string, string> = {
  true: 'Sí',
  false: 'No',
  draft: 'Sin enviar',
  issued: 'Emitida',
  void: 'Anulado',
  confirmed: 'Confirmado',
  active: 'Activo',
  reversed: 'Revertido',
  revoked: 'Revocado',
  suspended: 'Suspendido',
  archived: 'Archivado',
  pending_review: 'Por revisar',
  direct: 'Directo',
  general: 'General',
  company: 'Empresa',
  person: 'Persona',
  agency: 'Agencia',
  applied: 'Aplicada',
  reverted: 'Deshecha',
}

export type AuditChange = { field: string; old: string | null; new: string | null }

/** Cambios que una persona entiende. `hidden` cuenta los internos (identificadores, versiones, fechas de sistema). */
export function describeChanges(changes: AuditChange[]) {
  const visible = changes
    .filter((c) => c.field in FIELD_LABEL)
    .map((c) => ({
      label: FIELD_LABEL[c.field]!,
      // Rutas de archivos y datos bancarios: basta con saber que cambiaron.
      from: c.field === 'receipt_path' ? null : auditValue(c.old),
      to: c.field === 'receipt_path' ? null : auditValue(c.new),
    }))
  return { visible, hidden: changes.length - visible.length }
}

function auditValue(value: string | null) {
  if (value === null) return null
  if (value === '' || value === '[]' || value === '{}') return 'vacío'
  if (/^-?\d+\.\d{4,}$/.test(value))
    return value
      .replace(/0+$/, '')
      .replace(/\.$/, '.00')
      .replace(/(\.\d)$/, '$10')
  return VALUE_LABEL[value] ?? value
}
