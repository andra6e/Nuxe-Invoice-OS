import { describe, expect, it } from 'vitest'
import { toSlices } from '@/components/charts/donut'
import { smoothPath } from '@/lib/chart'
import { ringPath } from '@/lib/donut'
import { figures, ratio } from '@/lib/figures'
import { movementHref, movementRef, movementTitle, sortMovements } from '@/lib/movements'
import { recentMovementsSchema } from '@/lib/schemas'
import type { Analytics, Generated, Movement } from '@/server/types'

const numbers = (path: string) => (path.match(/-?\d+(\.\d+)?/g) ?? []).map(Number)

describe('curva del flujo financiero', () => {
  it('pasa por todos los puntos', () => {
    const points: [number, number][] = [
      [0, 100],
      [10, 40],
      [20, 90],
      [30, 90],
    ]
    const path = smoothPath(points)
    for (const [x, y] of points) expect(path).toContain(`${x.toFixed(1)},${y.toFixed(1)}`)
    expect(smoothPath([])).toBe('')
    expect(smoothPath([[5, 5]])).toBe('M5.0,5.0')
  })
  it('entre dos meses nunca se sale de sus valores: no inventa picos ni pérdidas', () => {
    const ys = [100, 100, 99, 5, 5, 60, 0, 100]
    const path = smoothPath(ys.map((y, i) => [i * 10, y]))
    path
      .split('C')
      .slice(1)
      .forEach((segment, i) => {
        const [, c1, , c2] = numbers(segment)
        const [low, high] = [Math.min(ys[i]!, ys[i + 1]!), Math.max(ys[i]!, ys[i + 1]!)]
        for (const c of [c1!, c2!]) {
          expect(c).toBeGreaterThanOrEqual(low - 0.1)
          expect(c).toBeLessThanOrEqual(high + 0.1)
        }
      })
  })
})

describe('anillo de gastos', () => {
  it('una sola categoría es un anillo cerrado y una diminuta sigue siendo un trazo válido', () => {
    expect(ringPath(70, 100, 0, 2 * Math.PI, 3, 5).match(/Z/g)).toHaveLength(2)
    const tiny = ringPath(70, 100, 1, 1.0001, 3, 5)
    expect(tiny).not.toContain('NaN')
    expect(tiny.endsWith('Z')).toBe(true)
  })
  const item = (n: number) => ({ key: `k${n}`, label: `Categoría ${n}`, amount: `${n}.10`, share: '10.0' })
  it('hasta el máximo no agrupa nada', () => {
    const { slices, cut } = toSlices([1, 2, 3].map(item), { top: 3 })
    expect(slices.map((s) => s.key)).toEqual(['k1', 'k2', 'k3'])
    expect(cut).toBe(3)
  })
  it('lo que no cabe va a «Otras», que suma sus partes y dice cuáles son', () => {
    const { slices } = toSlices([5, 4, 3, 2].map(item), { top: 3, others: 'Otras' })
    expect(slices).toHaveLength(3)
    expect(slices[2]).toMatchObject({
      label: 'Otras 2',
      amount: '5.20',
      share: '20.0',
      parts: [
        { label: 'Categoría 3', amount: '3.10' },
        { label: 'Categoría 2', amount: '2.10' },
      ],
    })
  })
})

const movement = (m: Partial<Movement>): Movement => ({
  kind: 'out',
  id: 'abcdef12-0000-4000-8000-000000000000',
  source_id: 's1',
  date: '2026-01-10',
  business_id: 'b1',
  client: null,
  vendor: null,
  category: null,
  method: null,
  description: null,
  reference: null,
  invoices: [],
  currency: 'USD',
  amount: '10.00',
  converted: '10.00',
  rate: null,
  rate_date: null,
  status: 'confirmed',
  void_reason: null,
  ...m,
})

describe('movimientos recientes', () => {
  it('la referencia es la escrita, las facturas que salda o el inicio de su identificador', () => {
    const invoices = ['AAA-1', 'AAA-2'].map((number) => ({ id: number, number, amount: '1', currency: 'USD' }))
    expect(movementRef(movement({ reference: 'TRX-9', invoices }))).toBe('TRX-9')
    expect(movementRef(movement({ invoices }))).toBe('AAA-1, AAA-2')
    expect(movementRef(movement({}))).toBe('#ABCDEF12')
  })
  it('un cobro lleva al cobro y una salida a su gasto', () => {
    expect(movementHref(movement({ kind: 'in' }))).toBe('/payments/s1')
    expect(movementHref(movement({}))).toBe('/expenses/s1')
    expect(movementTitle(movement({ category: 'Equipo' }))).toBe('Equipo')
  })
  it('ordena por importe con signo y en la moneda del reporte, sin tocar la lista original', () => {
    const items = [
      movement({ id: 'a', kind: 'in', amount: '50.00', converted: '50.00' }),
      movement({ id: 'b', currency: 'HNL', amount: '900.00', converted: '34.00' }),
      movement({ id: 'c', kind: 'in', amount: '9.00', converted: '9.00' }),
    ]
    expect(sortMovements(items, 'amount', 1).map((m) => m.id)).toEqual(['b', 'c', 'a'])
    expect(sortMovements(items, 'amount', -1).map((m) => m.id)).toEqual(['a', 'c', 'b'])
    expect(items.map((m) => m.id)).toEqual(['a', 'b', 'c'])
  })
  it('a igualdad conserva el orden de la base', () => {
    const items = ['a', 'b', 'c'].map((id) => movement({ id }))
    expect(sortMovements(items, 'date', -1).map((m) => m.id)).toEqual(['a', 'b', 'c'])
  })
  it('la búsqueda rechaza filtros, monedas y negocios que no son válidos', () => {
    const ok = { q: ' cámara ', tipo: 'salidas', moneda: 'USD', negocio: null }
    expect(recentMovementsSchema.parse(ok).q).toBe('cámara')
    for (const bad of [{ tipo: 'todo' }, { moneda: 'usd' }, { negocio: 'otro' }, { q: 'x'.repeat(101) }])
      expect(recentMovementsSchema.safeParse({ ...ok, ...bad }).success).toBe(false)
  })
})

describe('cifras del Resumen', () => {
  const none = { income: '0.00', expense: '0.00', result: '0.00', income_count: 0, expense_count: 0 }
  const report = (caja: object, servicio: object = none) =>
    ({ metrics: { emision: none, caja, servicio }, compare: null }) as unknown as Analytics
  const generated = (count: number) =>
    ({
      count,
      total: '100.00',
      previous: null,
      estimate: { expense: '30.00', result: '70.00', margin: '70.0' },
    }) as unknown as Generated

  it('sin operaciones no hay cifra, que no es lo mismo que cero', () => {
    const f = figures(report(none), generated(0))
    expect([f.generated.value, f.accrued.value, f.profit.value, f.cash.value]).toEqual([null, null, null, null])
  })
  it('usa los importes de la base tal cual', () => {
    const f = figures(
      report(
        { ...none, income: '80.00', result: '80.00', income_count: 1 },
        { ...none, expense: '30.00', expense_count: 2 },
      ),
      generated(1),
    )
    expect([f.generated.value, f.accrued.value, f.profit.value]).toEqual(['100.00', '30.00', '70.00'])
    expect([f.collected.value, f.paid.value, f.cash.value]).toEqual(['80.00', null, '80.00'])
  })
  it('un medidor sin con qué comparar queda vacío', () => {
    expect(ratio('50', '100')).toBe(0.5)
    expect(ratio('50', null)).toBeNull()
    expect(ratio('50', '0')).toBeNull()
    expect(ratio(null, '100')).toBeNull()
  })
})
