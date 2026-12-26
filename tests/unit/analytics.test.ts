import { describe, expect, it } from 'vitest'
import { change, isRowKind, parseBasis } from '@/lib/analytics'
import { niceTicks } from '@/lib/chart'
import { csvCell, toCsv } from '@/lib/csv'

describe('CSV (X17)', () => {
  it('un texto que parece fórmula se neutraliza', () => {
    for (const bad of ['=SUM(A1)', '+1+2', '-2+3', '@cmd', '\t=1', '  =1+1', '\r=1'])
      expect(csvCell(bad).replace(/^"/, '')).toMatch(/^'/)
  })
  it('los importes siguen siendo números, también los negativos', () => {
    expect(csvCell('-18.87')).toBe('-18.87')
    expect(csvCell(12)).toBe('12')
  })
  it('escapa comas, comillas y saltos, y deja vacío lo que no existe', () => {
    expect(csvCell('Diseño, "logo"')).toBe('"Diseño, ""logo"""')
    expect(csvCell('a\nb')).toBe('"a\nb"')
    expect(csvCell(null)).toBe('')
    expect(toCsv([['Año', 1], []])).toBe('\uFEFFAño,1\r\n\r\n')
  })
})

describe('comparación y ejes', () => {
  it('sin base positiva no hay porcentaje: nunca se muestra 0 % inventado', () => {
    expect(change('150', '100')).toBe(50)
    expect(change('100', '100')).toBe(0)
    expect(change('0', '80')).toBe(-100)
    expect(change('100', undefined)).toBeNull()
    expect(change('100', '0')).toBeNull()
    expect(change('100', '-50')).toBeNull()
  })
  it('las marcas del eje cubren el máximo con pasos limpios', () => {
    expect(niceTicks(0)).toEqual([0])
    expect(niceTicks(930)).toEqual([0, 250, 500, 750, 1000])
    expect(niceTicks(0.3).at(-1)).toBeGreaterThanOrEqual(0.3)
  })
  it('parámetros desconocidos caen a la base por servicio', () => {
    expect(parseBasis('otra')).toBe('servicio')
    expect(isRowKind('receivable')).toBe(true)
    expect(isRowKind('toString')).toBe(false)
  })
})
