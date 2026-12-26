/** Colores con nombre propio; de ahí en adelante, «Otros» en neutro. */
export const TOP = 7
export const hue = (i: number) => (i < TOP ? `var(--cat-${i + 1})` : 'var(--border-strong)')
/** Categorías de gasto: turquesa, ámbar, violeta, cian, naranja y azul, validados entre vecinos en los dos temas. */
export const EXPENSE_TOP = 6
export const expenseHue = (i: number) => (i < EXPENSE_TOP ? `var(--exp-${i + 1})` : 'var(--border-strong)')
