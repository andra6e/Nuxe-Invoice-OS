/** Marcas limpias de un eje que empieza en 0: 1, 2, 2.5 o 5 × 10ⁿ. */
export function niceTicks(max: number, count = 4): number[] {
  if (!(max > 0)) return [0]
  const raw = max / count
  const base = 10 ** Math.floor(Math.log10(raw))
  const step = ([1, 2, 2.5, 5, 10].find((m) => m * base >= raw) ?? 10) * base
  const n = Math.ceil(max / step - 1e-9)
  return Array.from({ length: n + 1 }, (_, i) => Number((i * step).toPrecision(12)))
}

/** Lo mismo cuando la serie baja de 0: se añaden hacia abajo pasos del mismo tamaño. */
export function niceRange(min: number, max: number, count = 4): number[] {
  if (min >= 0) return niceTicks(max, count)
  const all = niceTicks(Math.max(max, -min), count)
  const step = all[1] ?? 1
  const down = Math.ceil(-min / step - 1e-9)
  const up = Math.ceil(Math.max(0, max) / step - 1e-9)
  return Array.from({ length: down + up + 1 }, (_, i) => Number(((i - down) * step).toPrecision(12)))
}

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
/** «2026-03» → «mar 2026» o «mar». */
export const monthLabel = (month: string, year = true) => {
  const [y, m] = month.split('-')
  return `${MONTHS[Number(m) - 1]}${year ? ` ${y}` : ''}`
}
