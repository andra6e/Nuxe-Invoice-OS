import 'server-only'
import { BASIS, parseBasis, type Basis } from '@/lib/analytics'
import { resolvePeriod, type Period, type PeriodKey, type Range } from '@/lib/period'
import { can } from '@/lib/permissions'
import { getActiveCurrencies, getYears } from './queries'
import { requireAppContext } from './session'
import type { Business, Currency } from './types'

export type RawParams = Record<string, string | string[] | undefined>
export const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)

export type ReportParams = {
  org: { id: string; name: string; today: string }
  /** Con qué tramo se compara; null si no hay anterior. */
  compare: Range | null
  period: Period
  /** Años del selector de período. */
  years: number[]
  basis: Basis
  currency: string
  currencies: Currency[]
  /** Negocio del reporte, o null en consolidado (solo los negocios que la persona puede ver). */
  business: Business | null
  readable: Business[]
  clientId: string | null
  /** Argumentos comunes de get_analytics y get_report_rows. */
  args: Record<string, unknown>
  /** Los mismos filtros para enlaces, detalle y CSV. */
  query: (extra?: Record<string, string | null>) => string
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
export const isUuid = (v: string | null | undefined): v is string => !!v && UUID.test(v)

/** Filtros de un reporte desde la URL y el selector de negocio. null si la persona no tiene analítica. */
export async function reportParams(raw: RawParams, fallback: PeriodKey = 'mes'): Promise<ReportParams | null> {
  const { org, businesses, scope } = await requireAppContext()
  const readable = businesses.filter((b) => can(b.permissions, 'analytics.read'))
  if (readable.length === 0) return null
  const [currencies, years] = await Promise.all([getActiveCurrencies(), getYears(org.id, org.today)])
  const period = resolvePeriod(
    { periodo: first(raw.periodo), desde: first(raw.desde), hasta: first(raw.hasta) },
    org.today,
    fallback,
  )
  const basis = parseBasis(first(raw.base))
  const currency = currencies.find((c) => c.code === first(raw.moneda))?.code ?? org.reporting_currency
  const business =
    readable.length === 1 ? readable[0]! : scope && readable.some((b) => b.id === scope.id) ? scope : null
  const client = first(raw.cliente)
  const clientId = isUuid(client) ? client : null
  // Con el período de servicio en curso se compara con el anterior completo: los períodos terminan a fin de mes y
  // cortar el anterior a mitad dejaría fuera casi todo. En emisión y caja, hasta el mismo día relativo.
  const compare = basis === 'servicio' ? period.previous : period.previousToDate
  return {
    org,
    compare,
    period,
    years,
    basis,
    currency,
    currencies,
    business,
    readable,
    clientId,
    args: {
      organization_id: org.id,
      business_id: business?.id ?? null,
      from: period.from,
      to: period.to,
      currency,
      basis: BASIS[basis].sql,
      compare_from: compare?.from ?? null,
      compare_to: compare?.to ?? null,
      client_id: clientId,
    },
    query: (extra = {}) => {
      const q = new URLSearchParams()
      const all: Record<string, string | null | undefined> = {
        periodo: period.key,
        desde: period.key === 'rango' ? period.from : null,
        hasta: period.key === 'rango' ? period.to : null,
        base: basis,
        moneda: currency,
        cliente: clientId,
        ...extra,
      }
      for (const [k, v] of Object.entries(all)) if (v) q.set(k, v)
      return q.toString()
    },
  }
}
