import type { Movement } from '@/server/types'

export const MOVEMENT_KINDS = { todos: 'all', entradas: 'in', salidas: 'out', anulados: 'void' } as const
export type MovementFilter = keyof typeof MOVEMENT_KINDS

export const movementHref = (m: Pick<Movement, 'kind' | 'source_id'>) =>
  m.kind === 'in' ? `/payments/${m.source_id}` : `/expenses/${m.source_id}`

/** Quién pagó o a quién se le pagó; si no se sabe, qué fue. */
export const movementTitle = (m: Movement) =>
  m.kind === 'in' ? (m.client ?? 'Cobro') : (m.vendor ?? m.description ?? m.category ?? 'Gasto')

/** Con qué se identifica: su referencia, las facturas que salda o, si no tiene, el inicio de su identificador. */
export const movementRef = (m: Movement) =>
  m.reference || m.invoices.map((i) => i.number).join(', ') || `#${m.id.slice(0, 8).toUpperCase()}`

export type MovementSort = 'ref' | 'title' | 'date' | 'category' | 'amount' | 'status'

/** Entradas en positivo y salidas en negativo, en la moneda del reporte si hay tasa. */
const signed = (m: Movement) => (m.kind === 'in' ? 1 : -1) * Number(m.converted ?? m.amount)

/** Ordena las filas a la vista. A igualdad, conserva el orden de la base: lo más reciente primero. */
export function sortMovements(items: Movement[], by: MovementSort, dir: 1 | -1) {
  const text = (m: Movement) =>
    by === 'ref'
      ? movementRef(m)
      : by === 'title'
        ? movementTitle(m)
        : by === 'category'
          ? m.kind === 'in'
            ? 'Cobro'
            : (m.category ?? '')
          : by === 'status'
            ? `${m.status}-${m.kind}`
            : (m.date ?? '')
  return [...items].sort(
    (a, b) => dir * (by === 'amount' ? signed(a) - signed(b) : text(a).localeCompare(text(b), 'es', { numeric: true })),
  )
}
