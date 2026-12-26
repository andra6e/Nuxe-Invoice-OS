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
