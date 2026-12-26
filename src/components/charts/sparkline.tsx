/** Tendencia de los últimos meses bajo una cifra. Decorativa: el gráfico de evolución da los importes. */
export function Sparkline({ values, color }: { values: number[]; color: string }) {
  if (values.length < 2 || values.every((v) => v === 0)) return <div aria-hidden className="h-8" />
  const min = Math.min(0, ...values)
  const max = Math.max(0, ...values)
  const at = (v: number, i: number) =>
    `${((i / (values.length - 1)) * 100).toFixed(2)},${(30 - ((v - min) / (max - min)) * 28).toFixed(2)}`
  const line = values.map(at).join(' ')
  return (
    <svg viewBox="0 0 100 32" preserveAspectRatio="none" className="block h-8 w-full" aria-hidden>
      <polygon
        points={`0,${30 - ((0 - min) / (max - min)) * 28} ${line} 100,${30 - ((0 - min) / (max - min)) * 28}`}
        fill={color}
        opacity="0.12"
        className="animate-[fade_600ms_linear_500ms_backwards]"
      />
      <polyline
        points={line}
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
        className="animate-[wipe-x_900ms_var(--ease-chart)_160ms_backwards]"
      />
    </svg>
  )
}
