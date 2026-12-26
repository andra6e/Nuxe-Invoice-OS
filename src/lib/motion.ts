/**
 * Movimiento de toda la aplicación, en dos capas:
 *
 * - Funcional: explica un cambio (entra, sale, crece, pasa de un valor a otro). Dura menos de un segundo y no se repite.
 *   Sus valores están aquí y, para lo que se anima solo con CSS, en globals.css (--dur-*, --ease-*, --stagger).
 * - Ambiental: luz y partículas del Resumen. Vive entera en globals.css («Capa ambiental») y components/motion/ambient:
 *   ciclos largos y desfasados, solo transform y opacity, detrás del contenido y sin recibir clics.
 *
 * Las entradas duran más que las salidas. `MotionConfig reducedMotion="user"` (AppFrame) y el bloque
 * prefers-reduced-motion de globals.css apagan los desplazamientos, los contadores y toda la capa ambiental.
 */
export const DUR = { fast: 0.12, base: 0.2, slow: 0.34, chart: 0.72, count: 0.95 } as const
export const EASE = { out: [0.2, 0, 0, 1], inOut: [0.4, 0, 0.2, 1], count: [0.16, 0.84, 0.3, 1] } as const

/** Indicador que se desliza entre opciones (menú, pestañas, controles segmentados). */
export const SLIDE = { type: 'spring', duration: 0.32, bounce: 0.14 } as const

/** Contenido que se abre y se cierra en altura. */
export const collapse = {
  initial: { height: 0, opacity: 0 },
  animate: { height: 'auto', opacity: 1, transition: { duration: DUR.slow, ease: EASE.out } },
  exit: { height: 0, opacity: 0, transition: { duration: DUR.base, ease: EASE.inOut } },
} as const

/** Aparece una fila o un aviso; se va más rápido de lo que llega. */
export const pop = {
  initial: { opacity: 0, y: 8, scale: 0.98 },
  animate: { opacity: 1, y: 0, scale: 1, transition: { duration: DUR.base, ease: EASE.out } },
  exit: { opacity: 0, scale: 0.98, transition: { duration: DUR.fast } },
} as const
