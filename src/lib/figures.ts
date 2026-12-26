import type { Analytics, Generated } from '@/server/types'

/**
 * Cifras del Resumen y del análisis financiero, con las definiciones de FINANCIAL_RULES: aquí no se calcula ningún
 * importe, solo se elige el que ya dio la base. `null` = sin operaciones, distinto de un 0 real.
 */
export function figures(a: Analytics, g: Generated) {
  const { emision, caja, servicio } = a.metrics
  const before = a.compare
  const estimate = g.estimate!
  const spent = servicio.expense_count > 0
  const moved = caja.income_count + caja.expense_count > 0
  const pair = (value: string | null, previous?: string | null) => ({ value, previous: previous ?? undefined })
  return {
    /** Trabajo del período de servicio, con lo que falta enviar. */
    generated: pair(g.count ? g.total : null, g.previous),
    accrued: pair(spent ? estimate.expense : null, estimate.previous_expense),
    /** Generado − gastos devengados. */
    profit: pair(g.count || spent ? estimate.result : null, estimate.previous_result),
    margin: estimate.margin,
    issued: pair(
      emision.income_count ? emision.income : null,
      before?.emision.income_count ? before.emision.income : null,
    ),
    collected: pair(caja.income_count ? caja.income : null, before?.caja.income_count ? before.caja.income : null),
    paid: pair(caja.expense_count ? caja.expense : null, before?.caja.expense_count ? before.caja.expense : null),
    /** Cobrado − gastos pagados. */
    cash: pair(
      moved ? caja.result : null,
      before && before.caja.income_count + before.caja.expense_count > 0 ? before.caja.result : null,
    ),
  }
}

/** Qué parte de `whole` es `part`, para los medidores. null si no hay con qué comparar. */
export const ratio = (part: string | null, whole: string | null | undefined) =>
  part !== null && Number(whole) > 0 ? Number(part) / Number(whole) : null
