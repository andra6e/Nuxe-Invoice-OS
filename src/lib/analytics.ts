/** Bases de reporte (FINANCIAL_RULES §5). Cada una responde a una pregunta distinta y nunca se suman entre sí. */
export type Basis = 'servicio' | 'emision' | 'caja'
export type OpKind = 'service' | 'issue' | 'cash_in' | 'accrued' | 'cash_out'
export type RowKind = OpKind | 'receivable' | 'payable'

export const parseBasis = (v: string | null | undefined): Basis => (v === 'emision' || v === 'caja' ? v : 'servicio')

/** Cómo se llama y qué operaciones usa cada base. Toda cifra lleva su base en la etiqueta. */
export const BASIS: Record<
  Basis,
  {
    sql: 'service' | 'issue' | 'cash'
    by: string
    income: string
    expense: string
    result: string
    incomeKind: OpKind
    expenseKind: OpKind
    hint: string
  }
> = {
  servicio: {
    sql: 'service',
    by: 'por período de servicio',
    // «Generado» a secas incluye los borradores (Resumen); aquí solo cuenta lo emitido.
    income: 'Generado emitido',
    expense: 'Gastos devengados',
    result: 'Resultado de lo generado',
    incomeKind: 'service',
    expenseKind: 'accrued',
    hint: 'Cada factura cuenta en el mes en que termina su período de servicio, se haya cobrado o no.',
  },
  emision: {
    sql: 'issue',
    by: 'por fecha de emisión',
    income: 'Facturado',
    expense: 'Gastos devengados',
    result: 'Resultado de lo facturado',
    incomeKind: 'issue',
    expenseKind: 'accrued',
    hint: 'Cada factura cuenta en el mes en que se emitió, se haya cobrado o no.',
  },
  caja: {
    sql: 'cash',
    by: 'por fecha de pago',
    income: 'Cobrado',
    expense: 'Gastos pagados',
    result: 'Flujo de caja neto',
    incomeKind: 'cash_in',
    expenseKind: 'cash_out',
    hint: 'Solo el dinero que entró y salió, en la fecha en que se movió.',
  },
}

export const KIND_LABEL: Record<RowKind, string> = {
  service: 'Producción por período de servicio',
  issue: 'Facturado por emisión',
  cash_in: 'Cobrado por fecha de pago',
  accrued: 'Gastos devengados por fecha del gasto',
  cash_out: 'Gastos pagados por fecha de pago',
  receivable: 'Facturas por cobrar',
  payable: 'Gastos por pagar',
}

export const ROW_KINDS = Object.keys(KIND_LABEL) as RowKind[]
export const isRowKind = (v: string | null | undefined): v is RowKind => ROW_KINDS.some((k) => k === v)

export const RATE_KIND_LABEL: Record<string, string> = {
  direct: 'Registrada',
  derived: 'Derivada del par inverso',
  crossed: 'Cruzada por USD',
}

export const BUCKET_LABEL: Record<string, string> = {
  current: 'Por vencer',
  '0-30': '0–30 días',
  '31-60': '31–60 días',
  '61-90': '61–90 días',
  '90+': 'Más de 90 días',
}

/** Etiqueta obligatoria de toda cifra convertida (FINANCIAL_RULES §7.7). */
export const convertedLabel = (currency: string) => `Convertido a ${currency} con tasas de la fecha de cada operación`

/** Pantalla del registro que hay detrás de una fila. */
export const rowHref = (kind: RowKind, id: string) =>
  kind === 'cash_in'
    ? `/payments/${id}`
    : kind === 'service' || kind === 'issue' || kind === 'receivable'
      ? `/invoices/${id}`
      : `/expenses/${id}`

/**
 * Variación porcentual frente a otro período. null si no hay base positiva con qué comparar:
 * se muestra «sin datos comparables», nunca 0 % (FINANCIAL_RULES §6).
 */
export function change(current: string, previous: string | undefined): number | null {
  const a = Number(current)
  const b = Number(previous)
  if (previous === undefined || !Number.isFinite(a) || !(b > 0)) return null
  return Math.round(((a - b) / b) * 1000) / 10
}
