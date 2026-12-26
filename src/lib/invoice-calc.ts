/**
 * Aritmética decimal exacta para la VISTA PREVIA de una factura (FINANCIAL_RULES §1).
 * Los importes que valen los calcula siempre la base (save_invoice_draft); esto solo los anticipa
 * con el mismo redondeo (mitad lejos de cero, por línea y por impuesto). Nunca usa float.
 */

const QUANTITY_SCALE = 3
const RATE_SCALE = 4

/** «12.5» con escala 2 → 1250n. Devuelve null si no es un número no negativo con esa precisión. */
export function parseDecimal(value: string | null | undefined, scale: number, maxDigits = 9): bigint | null {
  const m = /^(\d+)(?:\.(\d*))?$/.exec((value ?? '').trim())
  if (m && m[1]!.length > maxDigits) return null
  if (!m) return null
  const fraction = m[2] ?? ''
  if (/[1-9]/.test(fraction.slice(scale))) return null
  return BigInt(m[1]! + fraction.slice(0, scale).padEnd(scale, '0'))
}

/** 1250n con escala 2 → «12.50». */
export function formatDecimal(value: bigint, scale: number) {
  const negative = value < 0n
  const digits = String(negative ? -value : value).padStart(scale + 1, '0')
  const whole = digits.slice(0, digits.length - scale)
  return (negative ? '-' : '') + (scale ? `${whole}.${digits.slice(-scale)}` : whole)
}

/** Cambia de escala redondeando la mitad lejos de cero, como round() de Postgres sobre numeric. */
export function rescale(value: bigint, from: number, to: number) {
  if (to >= from) return value * 10n ** BigInt(to - from)
  const divisor = 10n ** BigInt(from - to)
  const half = divisor / 2n
  return value >= 0n ? (value + half) / divisor : -((-value + half) / divisor)
}

export type CalcLine = { quantity: string; unit_price: string; line_discount?: string | null }
export type CalcTax = { id: string; name: string; rate: string }

export type CalcResult = {
  /** Total de cada línea, o null si la línea está incompleta o no es válida. */
  lines: (string | null)[]
  subtotal: string
  invoice_discount: string
  taxes: { id: string; name: string; rate: string; base_amount: string; amount: string }[]
  tax_total: string
  total: string
  discountTooHigh: boolean
}

export function calculateInvoice(
  lines: CalcLine[],
  invoiceDiscount: string | null | undefined,
  taxes: CalcTax[],
  decimals: number,
): CalcResult {
  let subtotal = 0n
  const lineTotals = lines.map((line) => {
    const quantity = parseDecimal(line.quantity, QUANTITY_SCALE)
    const price = parseDecimal(line.unit_price, decimals)
    const discount = parseDecimal(line.line_discount || '0', decimals)
    if (quantity === null || quantity === 0n || price === null || discount === null) return null
    const net = quantity * price - rescale(discount, decimals, decimals + QUANTITY_SCALE)
    if (net < 0n) return null
    const total = rescale(net, decimals + QUANTITY_SCALE, decimals)
    subtotal += total
    return formatDecimal(total, decimals)
  })

  const discount = parseDecimal(invoiceDiscount || '0', decimals) ?? 0n
  const discountTooHigh = discount > subtotal
  const taxable = discountTooHigh ? 0n : subtotal - discount

  let taxTotal = 0n
  const taxLines = taxes.map((tax) => {
    const rate = parseDecimal(tax.rate, RATE_SCALE) ?? 0n
    // base (escala d) × porcentaje (escala 4) / 100 → escala d + 6
    const amount = rescale(taxable * rate, decimals + RATE_SCALE + 2, decimals)
    taxTotal += amount
    return { ...tax, base_amount: formatDecimal(taxable, decimals), amount: formatDecimal(amount, decimals) }
  })

  return {
    lines: lineTotals,
    subtotal: formatDecimal(subtotal, decimals),
    invoice_discount: formatDecimal(discount, decimals),
    taxes: taxLines,
    tax_total: formatDecimal(taxTotal, decimals),
    total: formatDecimal(taxable + taxTotal, decimals),
    discountTooHigh,
  }
}

/** Suma importes ya redondeados (para subtotales por cliente final). */
export function sumAmounts(amounts: string[], decimals: number) {
  return formatDecimal(
    // Un total de línea puede tener más cifras que lo que se escribe a mano (hasta numeric(18,4)).
    amounts.reduce((sum, a) => sum + (parseDecimal(a, decimals, 14) ?? 0n), 0n),
    decimals,
  )
}
