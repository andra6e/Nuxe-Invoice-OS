'use client'

import { animate, useReducedMotion } from 'motion/react'
import * as React from 'react'
import { formatMoney } from '@/lib/format'
import { DUR, EASE } from '@/lib/motion'

/**
 * Cifra que pasa del valor anterior al nuevo al cambiar un filtro. La primera vez se muestra tal cual: una cifra nunca
 * aparece contando desde cero. El texto final siempre es el importe exacto que vino de la base.
 */
export function Amount({ value, currency }: { value: string; currency: string }) {
  const ref = React.useRef<HTMLSpanElement>(null)
  const last = React.useRef({ value, currency })
  const reduced = useReducedMotion()
  const text = formatMoney(value, currency)

  React.useEffect(() => {
    const from = last.current
    last.current = { value, currency }
    const el = ref.current
    if (!el || reduced || from.currency !== currency || from.value === value) return
    const run = animate(Number(from.value), Number(value), {
      duration: DUR.slow,
      ease: EASE.out,
      onUpdate: (v) => (el.textContent = formatMoney(v.toFixed(2), currency)),
      onComplete: () => (el.textContent = text),
    })
    return () => {
      run.stop()
      el.textContent = text
    }
  }, [value, currency, text, reduced])

  return <span ref={ref}>{text}</span>
}
