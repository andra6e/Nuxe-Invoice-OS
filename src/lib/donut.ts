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

const at = (r: number, a: number) => `${(r * Math.sin(a)).toFixed(2)},${(-r * Math.cos(a)).toFixed(2)}`

/**
 * Trazo de una parte del anillo entre los radios `r0` y `r1`, centrado en 0,0. La separación entre partes mide lo mismo
 * por dentro que por fuera y las esquinas van redondeadas. Una parte diminuta se queda en una línea visible.
 */
export function ringPath(r0: number, r1: number, start: number, end: number, gap: number, corner: number) {
  if (end - start >= 2 * Math.PI - 1e-6) {
    const ring = (r: number, sweep: 0 | 1) =>
      `M${at(r, 0)}A${r},${r} 0 1 ${sweep} ${at(r, Math.PI)}A${r},${r} 0 1 ${sweep} ${at(r, 0)}Z`
    return ring(r1, 1) + ring(r0, 0)
  }
  const mid = (start + end) / 2
  // Media separación, sin pasar nunca del centro de la parte.
  const pad = (r: number) => Math.min(gap / 2, Math.max(0, ((end - start) * r) / 2 - 0.6)) / r
  const a0 = (r: number) => Math.min(start + pad(r), mid)
  const a1 = (r: number) => Math.max(end - pad(r), mid)
  const c = Math.min(corner, (r1 - r0) / 2, ((a1(r1) - a0(r1)) * r1) / 2, ((a1(r0) - a0(r0)) * r0) / 2)
  const big = (r: number) => (a1(r) - a0(r) - (2 * c) / r > Math.PI ? 1 : 0)
  return [
    `M${at(r1, a0(r1) + c / r1)}`,
    `A${r1},${r1} 0 ${big(r1)} 1 ${at(r1, a1(r1) - c / r1)}`,
    `Q${at(r1, a1(r1))} ${at(r1 - c, a1(r1 - c))}`,
    `L${at(r0 + c, a1(r0 + c))}`,
    `Q${at(r0, a1(r0))} ${at(r0, a1(r0) - c / r0)}`,
    `A${r0},${r0} 0 ${big(r0)} 0 ${at(r0, a0(r0) + c / r0)}`,
    `Q${at(r0, a0(r0))} ${at(r0 + c, a0(r0 + c))}`,
    `L${at(r1 - c, a0(r1 - c))}`,
    `Q${at(r1, a0(r1))} ${at(r1, a0(r1) + c / r1)}Z`,
  ].join('')
}
