'use client'

import { animate, useReducedMotion } from 'motion/react'
import * as React from 'react'
import { DUR, EASE } from './motion'

/**
 * Pasa de unos valores a otros al cambiar un filtro. Solo entre los mismos elementos (`id`): con otros se muestran los
 * nuevos directamente, para que un punto nunca parezca el importe de un mes o una categoría que no es la suya.
 */
export function useTween(values: number[], id: string) {
  const reduced = useReducedMotion()
  const signature = values.join()
  const [shown, setShown] = React.useState({ id, values })
  const from = React.useRef({ id, values })
  React.useEffect(() => {
    const to = signature.split(',').map(Number)
    const start = from.current
    const show = (values: number[]) => {
      from.current = { id, values }
      setShown(from.current)
    }
    if (reduced || start.id !== id || start.values.length !== to.length) {
      show(to)
      return
    }
    const run = animate(0, 1, {
      duration: DUR.slow,
      ease: EASE.out,
      onUpdate: (t) => show(to.map((v, i) => start.values[i]! + (v - start.values[i]!) * t)),
    })
    return () => run.stop()
  }, [signature, id, reduced])
  return shown.id === id && shown.values.length === values.length ? shown.values : values
}
