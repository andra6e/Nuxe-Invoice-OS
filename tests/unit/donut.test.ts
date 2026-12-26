import { describe, expect, it } from 'vitest'
import { niceRange } from '@/lib/chart'
import { donutArcs } from '@/lib/donut'

describe('anillo por cliente', () => {
  it('las partes cubren la vuelta completa en orden', () => {
    const arcs = donutArcs([50, 25, 25])
    expect(arcs[0]).toEqual({ start: 0, end: Math.PI, mid: Math.PI / 2 })
    expect(arcs.at(-1)!.end).toBeCloseTo(2 * Math.PI)
    expect(donutArcs([0, 0]).every((a) => a.end === 0)).toBe(true)
  })
})

describe('eje con pérdidas', () => {
  it('baja de cero con el mismo paso y siempre incluye el cero', () => {
    expect(niceRange(0, 400)).toEqual([0, 100, 200, 300, 400])
    expect(niceRange(-150, 400)).toEqual([-200, -100, 0, 100, 200, 300, 400])
    expect(niceRange(-90, 0)).toEqual([-100, -75, -50, -25, 0])
  })
})
