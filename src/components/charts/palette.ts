/** Colores con nombre propio; de ahí en adelante, «Otros» en neutro. */
export const TOP = 7
export const hue = (i: number) => (i < TOP ? `var(--cat-${i + 1})` : 'var(--border-strong)')
/** Un solo tono de más a menos, para partes de un mismo gasto. */
const EXPENSE = [100, 84, 70, 57, 45, 35, 27]
export const expenseHue = (i: number) =>
  i < EXPENSE.length ? `color-mix(in oklab, var(--chart-out) ${EXPENSE[i]}%, var(--surface))` : 'var(--border-strong)'
