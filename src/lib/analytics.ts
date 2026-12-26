/** Bases de reporte (FINANCIAL_RULES §5). Cada una responde a una pregunta distinta y nunca se suman entre sí. */
export type Basis = 'servicio' | 'emision' | 'caja'
export type OpKind = 'service' | 'issue' | 'cash_in' | 'accrued' | 'cash_out'

export const parseBasis = (v: string | null | undefined): Basis => (v === 'emision' || v === 'caja' ? v : 'servicio')

export const KIND_LABEL: Record<OpKind, string> = {
  service: 'Producción por período de servicio',
  issue: 'Facturado por emisión',
  cash_in: 'Cobrado por fecha de pago',
  accrued: 'Gastos devengados por fecha del gasto',
  cash_out: 'Gastos pagados por fecha de pago',
}

export const RATE_KIND_LABEL: Record<string, string> = {
  direct: 'Registrada',
  derived: 'Derivada del par inverso',
  crossed: 'Cruzada por USD',
}

/** Etiqueta obligatoria de toda cifra convertida (FINANCIAL_RULES §7.7). */
export const convertedLabel = (currency: string) => `Convertido a ${currency} con tasas de la fecha de cada operación`
