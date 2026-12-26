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

/**
 * Curva suave que pasa por todos los puntos sin inventar máximos ni mínimos entre ellos (cúbica monótona de
 * Fritsch–Carlson). `points` va de izquierda a derecha.
 */
export function smoothPath(points: [x: number, y: number][]) {
  const f = (n: number) => n.toFixed(1)
  if (points.length === 0) return ''
  const start = `M${f(points[0]![0])},${f(points[0]![1])}`
  if (points.length === 1) return start
  const n = points.length
  const dx = points.slice(1).map((p, i) => p[0] - points[i]![0])
  const slope = points.slice(1).map((p, i) => (p[1] - points[i]![1]) / (dx[i]! || 1))
  const tangent = points.map((_, i) => {
    if (i === 0) return slope[0]!
    if (i === n - 1) return slope[n - 2]!
    const [a, b] = [slope[i - 1]!, slope[i]!]
    // En un máximo, un mínimo o un tramo llano la curva pasa horizontal: así no se sale de los datos.
    return a * b <= 0
      ? 0
      : (3 * (dx[i - 1]! + dx[i]!)) / ((2 * dx[i]! + dx[i - 1]!) / a + (dx[i]! + 2 * dx[i - 1]!) / b)
  })
  return points.slice(1).reduce((path, [x, y], i) => {
    const [x0, y0] = points[i]!
    const h = dx[i]! / 3
    return `${path}C${f(x0 + h)},${f(y0 + tangent[i]! * h)} ${f(x - h)},${f(y - tangent[i + 1]! * h)} ${f(x)},${f(y)}`
  }, start)
}
