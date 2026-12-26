/** Filas desplegadas de una lista por su posición, que siguen a su línea cuando la lista cambia. */
type Rows = ReadonlySet<number>

/** Entra una fila en `at`; las de abajo bajan una posición. */
export function insertAt(open: Rows, at: number, opened = true): Rows {
  const next = new Set([...open].map((i) => (i >= at ? i + 1 : i)))
  if (opened) next.add(at)
  return next
}

/** Sale la fila `at`; las de abajo suben. */
export const removeAt = (open: Rows, at: number): Rows =>
  new Set([...open].filter((i) => i !== at).map((i) => (i > at ? i - 1 : i)))

/** Se intercambian las filas `at` y la siguiente. */
export const swapAt = (open: Rows, at: number): Rows =>
  new Set([...open].map((i) => (i === at ? at + 1 : i === at + 1 ? at : i)))
