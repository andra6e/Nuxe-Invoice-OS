import type { RateOption } from '@/server/types'

/** Días a partir de los que una tasa se muestra como no actualizada (A10). No impide usarla. */
export const STALE_RATE_DAYS = 7

const day = (iso: string) => Date.parse(`${iso}T00:00:00Z`) / 86_400_000

/** Días entre la fecha de la tasa y la de la operación. */
export const rateAge = (rateDate: string, date: string) => Math.max(0, day(date) - day(rateDate))

export const isStaleRate = (rateDate: string, date: string) => rateAge(rateDate, date) > STALE_RATE_DAYS

/**
 * Tasas registradas entre dos monedas, en cualquier sentido, que ya existían en `date` (FINANCIAL_RULES §7),
 * de la más reciente a la más antigua. `keep` conserva una elegida aunque la fecha haya cambiado después.
 */
export function ratesFor(rates: RateOption[], a: string, b: string, date: string, keep?: string | null) {
  return rates
    .filter(
      (r) =>
        ((r.base === a && r.quote === b) || (r.base === b && r.quote === a)) &&
        (r.effective_date <= date || r.id === keep),
    )
    .slice(0, 15)
}
