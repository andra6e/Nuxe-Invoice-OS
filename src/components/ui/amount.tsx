'use client'

import { animate, useReducedMotion } from 'motion/react'
import * as React from 'react'
import { formatMoney } from '@/lib/format'
import { DUR, EASE } from '@/lib/motion'

/**
 * Cifra que pasa del valor anterior al nuevo al cambiar un filtro; si no cambia, no se mueve. Con `intro` además cuenta
 * una vez desde cero al abrir la pantalla (tarjetas del Resumen). El texto final siempre es el importe exacto que vino
 * de la base: los pasos intermedios son solo dibujo.
 */
export function Amount({ value, currency, intro }: { value: string; currency: string; intro?: boolean }) {
  const ref = React.useRef<HTMLSpanElement>(null)
  /** Lo que se ve ahora mismo, también a mitad de un cambio. */
  const shown = React.useRef<{ n: number; currency: string } | null>(null)
  const reduced = useReducedMotion()
  const text = formatMoney(value, currency)

  React.useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const to = Number(value)
    const first = shown.current === null
    // `.count-in` esconde la cifra hasta que llega el código, como mucho 0.9 s. Si ya se vio entera, no vuelve a cero.
    const hidden = first && intro && getComputedStyle(el).opacity === '0'
    if (first && intro) el.style.animation = 'none'
    const from = first ? (hidden ? 0 : to) : shown.current!.currency === currency ? shown.current!.n : to
    shown.current = { n: from, currency }
    if (from === to || reduced) {
      shown.current.n = to
      return
    }
    const draw = (n: number) => {
      shown.current!.n = n
      el.textContent = n === to ? text : formatMoney(n.toFixed(2), currency)
    }
    draw(from)
    const run = animate(from, to, {
      duration: intro && from === 0 ? DUR.count : DUR.slow,
      ease: intro && from === 0 ? EASE.count : EASE.out,
      onUpdate: draw,
      onComplete: () => draw(to),
    })
    return () => run.stop()
  }, [value, currency, text, reduced, intro])

  return (
    <span ref={ref} className={intro ? 'count-in' : undefined}>
      {text}
    </span>
  )
}
