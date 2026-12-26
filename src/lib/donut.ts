/** Ángulos (radianes, desde arriba y en el sentido del reloj) de cada parte de un anillo. */
export function donutArcs(values: number[]) {
  const total = values.reduce((n, v) => n + Math.max(0, v), 0)
  let start = 0
  return values.map((v) => {
    const size = total > 0 ? (Math.max(0, v) / total) * 2 * Math.PI : 0
    const arc = { start, end: start + size, mid: start + size / 2 }
    start = arc.end
    return arc
  })
}

/** Separa posiciones para que ninguna quede a menos de `gap` de otra ni salga de [min, max]. Conserva el orden. */
export function spreadLabels(ys: number[], gap: number, min: number, max: number) {
  const order = ys.map((y, i) => ({ y, i })).sort((a, b) => a.y - b.y)
  const step = Math.min(gap, order.length > 1 ? (max - min) / (order.length - 1) : gap)
  order.forEach((o, n) => (o.y = Math.max(o.y, n ? order[n - 1]!.y + step : min)))
  for (let n = order.length - 1; n >= 0; n--)
    order[n]!.y = Math.min(order[n]!.y, n < order.length - 1 ? order[n + 1]!.y - step : max)
  const out = [...ys]
  for (const o of order) out[o.i] = o.y
  return out
}
