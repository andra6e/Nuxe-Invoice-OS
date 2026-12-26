/** Criterios de fecha de la lista de facturas: cada uno responde a una pregunta distinta y se elige por separado. */
export type InvoiceDateField = 'issue' | 'service' | 'due' | 'payment'
export type DateParam = 'emision' | 'servicio' | 'vence' | 'pago'

export const DATE_FIELDS: Record<DateParam, { sql: InvoiceDateField; label: string; empty: string }> = {
  emision: { sql: 'issue', label: 'Fecha de emisión', empty: 'Sin fecha de emisión' },
  servicio: { sql: 'service', label: 'Período de servicio', empty: 'Sin período de servicio' },
  vence: { sql: 'due', label: 'Vencimiento', empty: 'Sin vencimiento' },
  pago: { sql: 'payment', label: 'Fecha de pago', empty: 'Sin pagos' },
}
export const DATE_PARAMS = Object.keys(DATE_FIELDS) as [DateParam, ...DateParam[]]

export const STATUS_OPTIONS = [
  ['all', 'Todos los estados'],
  ['pending', 'Por cobrar'],
  ['overdue', 'Vencidas'],
  ['paid', 'Pagadas'],
  ['draft', 'Sin enviar'],
  ['void', 'Anuladas'],
] as const

/** Columnas ordenables: parámetro de la URL → clave de list_invoices. */
export const SORTS = {
  numero: 'number',
  estado: 'status',
  cliente: 'client',
  emision: 'issue',
  servicio: 'service',
  total: 'total',
  pagado: 'paid',
  saldo: 'balance',
  vence: 'due',
} as const
export type SortParam = keyof typeof SORTS
export const SORT_PARAMS = Object.keys(SORTS) as [SortParam, ...SortParam[]]

/** Los filtros de la lista tal como viajan a la acción que carga un mes. */
export type InvoiceFilters = {
  estado: (typeof STATUS_OPTIONS)[number][0]
  q: string
  fecha: DateParam
  from: string | null
  to: string | null
  businessId: string | null
  orden: SortParam | null
  dir: 'asc' | 'desc'
}
