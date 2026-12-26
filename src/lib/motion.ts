/**
 * Movimiento de toda la aplicación. Los mismos valores están en globals.css (--dur-*, --ease-*) para lo que se anima
 * solo con CSS. Reglas: transform y opacity, entradas más largas que salidas, nada en bucle, y `MotionConfig
 * reducedMotion="user"` (AppFrame) más el bloque prefers-reduced-motion de globals.css apagan el desplazamiento.
 */
export const DUR = { fast: 0.12, base: 0.2, slow: 0.34, chart: 0.72 } as const
export const EASE = { out: [0.2, 0, 0, 1], inOut: [0.4, 0, 0.2, 1] } as const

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
