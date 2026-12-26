import 'server-only'

/**
 * Tasas de mercado diarias por fecha (currency-api, datos públicos CC0). Incluye el lempira y no pide clave.
 * Solo se le pide una fecha: nunca recibe datos de la organización.
 */
export const RATE_PROVIDER = 'currency-api'
const urls = (date: string) => [
  `https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@${date}/v1/currencies/usd.min.json`,
  `https://${date}.currency-api.pages.dev/v1/currencies/usd.min.json`,
]

/** Unidades de cada moneda por 1 USD en esa fecha, o null si ninguna de las dos direcciones la tiene. */
export async function fetchUsdRates(
  date: string,
  currencies: string[],
  get: typeof fetch = fetch,
): Promise<Record<string, number> | null> {
  for (const url of urls(date)) {
    try {
      const res = await get(url, { signal: AbortSignal.timeout(8000), cache: 'no-store' })
      if (!res.ok) continue
      const body = (await res.json()) as { date?: unknown; usd?: Record<string, unknown> }
      // La respuesta tiene que ser de la fecha pedida: una tasa de otro día no se guarda con esta.
      if (body.date !== date || !body.usd) continue
      const rates: Record<string, number> = {}
      for (const code of currencies) {
        const rate = body.usd[code.toLowerCase()]
        if (typeof rate === 'number' && Number.isFinite(rate) && rate > 0) rates[code] = rate
      }
      if (Object.keys(rates).length > 0) return rates
    } catch {
      // Sin red, tiempo agotado o JSON roto: se prueba la otra dirección.
    }
  }
  return null
}
