/**
 * Vista previa del reparto de un cobro. Aritmética decimal exacta con enteros escalados (bigint):
 * nada de coma flotante. La base de datos recalcula todo y es la que decide (A07, X11).
 */

const DECIMAL = /^(\d{1,12})(?:\.(\d{0,10}))?$/

/** «1500.5» con 2 decimales → 150050n. null si no es un número válido o tiene más decimales de los permitidos. */
export function toUnits(value: string, decimals: number): bigint | null {
  const m = DECIMAL.exec(value.trim())
  if (!m) return null
  const frac = m[2] ?? ''
  if (frac.length > decimals) return null
  return BigInt(m[1]! + frac.padEnd(decimals, '0'))
}

/** 150050n con 2 decimales → «1500.50». */
export function fromUnits(units: bigint, decimals: number): string {
  const negative = units < 0n
  const digits = (negative ? -units : units).toString().padStart(decimals + 1, '0')
  const int = digits.slice(0, digits.length - decimals)
  const frac = decimals > 0 ? '.' + digits.slice(digits.length - decimals) : ''
  return (negative ? '-' : '') + int + frac
}

/** División entera con redondeo «la mitad se aleja del cero», como round() de Postgres. */
function divRound(n: bigint, d: bigint): bigint {
  const q = n / d
  const r = n % d
  return 2n * (r < 0n ? -r : r) >= d ? q + (n < 0n ? -1n : 1n) : q
}

const RATE_DECIMALS = 10

/**
 * Lo que se aplica a la factura por `amount` del cobro.
 * `rate` es la tasa y `rateBase` su moneda base: si base = moneda del cobro, se multiplica; si no, se divide.
 * Sin tasa (misma moneda) se aplica lo mismo.
 */
export function appliedAmount(opts: {
  amount: string
  paymentCurrency: string
  paymentDecimals: number
  invoiceCurrency: string
  invoiceDecimals: number
  rate?: string | null
  rateBase?: string | null
}): string | null {
  const amount = toUnits(opts.amount, opts.paymentDecimals)
  if (amount === null) return null
  if (opts.paymentCurrency === opts.invoiceCurrency) return fromUnits(amount, opts.paymentDecimals)
  const rate = opts.rate ? toUnits(opts.rate, RATE_DECIMALS) : null
  if (!rate || rate <= 0n) return null
  const scale = (exp: number) => 10n ** BigInt(exp)
  // amount = A / 10^dp, rate = R / 10^10, resultado escalado a 10^di.
  const units =
    opts.rateBase === opts.paymentCurrency
      ? divRound(amount * rate * scale(opts.invoiceDecimals), scale(opts.paymentDecimals + RATE_DECIMALS))
      : divRound(amount * scale(RATE_DECIMALS + opts.invoiceDecimals), rate * scale(opts.paymentDecimals))
  return fromUnits(units, opts.invoiceDecimals)
}

/**
 * Reparto sugerido de un importe entre facturas en la misma moneda, de la más antigua a la más nueva.
 * Devuelve cuánto va a cada factura (solo las que reciben algo).
 */
export function suggestSplit(
  amount: string,
  decimals: number,
  invoices: { id: string; balance: string }[],
): { id: string; amount: string }[] {
  let left = toUnits(amount, decimals)
  if (left === null || left <= 0n) return []
  const out: { id: string; amount: string }[] = []
  for (const inv of invoices) {
    if (left <= 0n) break
    const balance = toUnits(inv.balance, decimals)
    if (balance === null || balance <= 0n) continue
    const take = balance < left ? balance : left
    out.push({ id: inv.id, amount: fromUnits(take, decimals) })
    left -= take
  }
  return out
}

/** Suma de importes en la misma moneda; null si alguno no es válido. */
export function sumAmounts(values: string[], decimals: number): string | null {
  let total = 0n
  for (const v of values) {
    const u = toUnits(v, decimals)
    if (u === null) return null
    total += u
  }
  return fromUnits(total, decimals)
}

/** a - b con los mismos decimales; null si alguno no es válido. */
export function subtractAmounts(a: string, b: string, decimals: number): string | null {
  const x = toUnits(a, decimals)
  const y = toUnits(b, decimals)
  return x === null || y === null ? null : fromUnits(x - y, decimals)
}

/** Compara dos importes: -1, 0 o 1 (null si alguno no es válido). */
export function compareAmounts(a: string, b: string, decimals: number): -1 | 0 | 1 | null {
  const x = toUnits(a, decimals)
  const y = toUnits(b, decimals)
  if (x === null || y === null) return null
  return x < y ? -1 : x > y ? 1 : 0
}
