import { describe, expect, it } from 'vitest'
import { donutArcs, spreadLabels } from '@/lib/donut'

describe('anillo por cliente', () => {
  it('las partes cubren la vuelta completa en orden', () => {
    const arcs = donutArcs([50, 25, 25])
    expect(arcs[0]).toEqual({ start: 0, end: Math.PI, mid: Math.PI / 2 })
    expect(arcs.at(-1)!.end).toBeCloseTo(2 * Math.PI)
    expect(donutArcs([0, 0]).every((a) => a.end === 0)).toBe(true)
  })

  it('separa los nombres encimados sin salirse ni cambiar el orden', () => {
    expect(spreadLabels([100, 100, 101], 30, 0, 200)).toEqual([100, 130, 160])
    expect(spreadLabels([195, 198], 30, 0, 200)).toEqual([170, 200])
    const many = spreadLabels([10, 10, 10, 10, 10, 10], 50, 0, 200)
    expect(Math.min(...many)).toBeGreaterThanOrEqual(0)
    expect(Math.max(...many)).toBeLessThanOrEqual(200)
    expect(spreadLabels([], 30, 0, 200)).toEqual([])
  })
})
