export type CurrencyCode = 'USD' | 'HNL' | 'EUR' | 'MXN' | (string & {})

const moneyFormatters = new Map<string, Intl.NumberFormat>()

/**
 * Formato de importes. Nunca se omite la moneda: USD → «$1,234.50», HNL → «L 1,234.50», MXN → «MX$1,234.50»
 * (el peso no se confunde con el dólar).
 * Recibe el importe como string o number tal como llega de Postgres (numeric).
 */
export function formatMoney(
  amount: number | string | null | undefined,
  currency: CurrencyCode,
  opts?: { compact?: boolean },
) {
  if (amount === null || amount === undefined || amount === '') return '—'
  const value = typeof amount === 'string' ? Number(amount) : amount
  if (!Number.isFinite(value)) return '—'
  const key = `${currency}|${opts?.compact ? 'c' : 'f'}`
  let fmt = moneyFormatters.get(key)
  if (!fmt) {
    fmt = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      currencyDisplay: currency === 'MXN' ? 'symbol' : 'narrowSymbol',
      notation: opts?.compact ? 'compact' : 'standard',
      minimumFractionDigits: opts?.compact ? 0 : 2,
      maximumFractionDigits: opts?.compact ? 1 : 2,
    })
    moneyFormatters.set(key, fmt)
  }
  const text = fmt.format(value)
  // Intl da «L1,234.50», «L\u00a01,234.50» o «HNL 1,234.50» según el motor: unificamos a «L 1,234.50».
  if (currency === 'HNL') return text.replace(/(HNL|L)[\s\u00a0]*/, 'L ')
  return text.replace(/\u00a0/g, ' ')
}

/** Importe exacto sin símbolo, con separador de miles: «1234.50» → «1,234.50». La moneda va en el encabezado. */
export function formatAmount(amount: string) {
  const m = /^(-?)(\d+)(\.\d+)?$/.exec(amount)
  if (!m) return '—'
  return `${m[1] ? '−' : ''}${m[2]!.replace(/\B(?=(\d{3})+$)/g, ',')}${m[3] ?? ''}`
}

/** Tasa de cambio con hasta 6 decimales significativos y sin ceros de relleno. */
export function formatRate(rate: number | string) {
  const value = typeof rate === 'string' ? Number(rate) : rate
  return new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 6 }).format(value)
}

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']

/**
 * Fecha de negocio (YYYY-MM-DD) sin conversión de zona: «2026-12-08» → «08 dic 2026».
 * Las fechas de negocio son días civiles y no deben desplazarse por la zona del navegador.
 */
export function formatDate(isoDate: string | null | undefined, empty = '—') {
  if (!isoDate) return empty
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate)
  if (!m) return '—'
  return `${m[3]} ${MONTHS[Number(m[2]) - 1]} ${m[1]}`
}

/**
 * Instante (timestamptz) en la zona de la organización: «26 dic 2026, 2:05 p. m.».
 * Se arma por partes porque el texto en español cambia entre Node y cada navegador (espacios, «de», ceros),
 * y esa diferencia rompe la hidratación.
 */
export function formatDateTime(iso: string | null | undefined, timeZone = 'America/Tegucigalpa') {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    })
      .formatToParts(d)
      .map((p) => [p.type, p.value]),
  )
  const hour = Number(parts.hour)
  return `${formatDate(`${parts.year}-${parts.month}-${parts.day}`)}, ${hour % 12 || 12}:${parts.minute} ${hour < 12 ? 'a. m.' : 'p. m.'}`
}

/** «en 3 días», «hace 2 horas»… para caducidades e historial. */
export function formatRelative(iso: string, now: Date = new Date()) {
  const diff = new Date(iso).getTime() - now.getTime()
  const rtf = new Intl.RelativeTimeFormat('es', { numeric: 'auto' })
  const abs = Math.abs(diff)
  const minute = 60_000
  const hour = 60 * minute
  const day = 24 * hour
  if (abs < hour) return rtf.format(Math.round(diff / minute), 'minute')
  if (abs < day) return rtf.format(Math.round(diff / hour), 'hour')
  return rtf.format(Math.round(diff / day), 'day')
}
