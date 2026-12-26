import { describe, expect, it } from 'vitest'
import { addMonths, periodTitle, resolvePeriod, yearOptions, shortRange } from '@/lib/period'
import { isStaleRate, rateAge, ratesFor } from '@/lib/rates'

describe('períodos', () => {
  it('el mes en curso se compara completo y hasta el mismo día', () => {
    expect(resolvePeriod({}, '2026-12-26')).toMatchObject({
      key: 'mes',
      label: 'diciembre de 2026',
      from: '2026-12-01',
      to: '2026-12-31',
      inProgress: true,
      previous: { from: '2026-11-01', to: '2026-11-30' },
      previousToDate: { from: '2026-11-01', to: '2026-11-26' },
    })
  })
  it('un mes más largo que el anterior no se sale de él', () => {
    expect(resolvePeriod({}, '2026-03-31').previousToDate).toEqual({ from: '2026-02-01', to: '2026-02-28' })
    expect(resolvePeriod({}, '2026-03-30').previousToDate).toEqual({ from: '2026-02-01', to: '2026-02-28' })
    expect(addMonths('2028-03-31', -1)).toBe('2028-02-29')
  })
  it('trimestre, año, mes anterior y últimos 12 meses', () => {
    const t = '2026-02-10'
    expect(resolvePeriod({ periodo: 'trimestre' }, t)).toMatchObject({
      from: '2026-01-01',
      to: '2026-03-31',
      previous: { from: '2025-10-01', to: '2025-12-31' },
      previousToDate: { from: '2025-10-01', to: '2025-11-10' },
    })
    expect(resolvePeriod({ periodo: 'anio' }, t)).toMatchObject({ from: '2026-01-01', to: '2026-12-31' })
    expect(resolvePeriod({ periodo: 'mes-anterior' }, '2026-01-05')).toMatchObject({
      from: '2025-12-01',
      to: '2025-12-31',
      inProgress: false,
    })
    expect(resolvePeriod({ periodo: '12m' }, t)).toMatchObject({ from: '2025-03-01', to: '2026-02-28' })
  })
  it('un rango propio se compara con los mismos días anteriores; uno inválido vuelve al mes', () => {
    expect(resolvePeriod({ periodo: 'rango', desde: '2026-02-01', hasta: '2026-02-10' }, '2026-06-01')).toMatchObject({
      previous: { from: '2026-01-22', to: '2026-01-31' },
    })
    expect(resolvePeriod({ periodo: 'rango', desde: '2026-02-31', hasta: '2026-03-10' }, '2026-06-01').key).toBe('mes')
    expect(resolvePeriod({ periodo: 'rango', desde: '2026-04-01', hasta: '2026-03-10' }, '2026-06-01').key).toBe('mes')
    expect(resolvePeriod({ periodo: 'todo' }, '2026-06-01')).toMatchObject({ from: null, previous: null })
  })
})

describe('períodos con año y mes', () => {
  const t = '2026-12-26'
  it('un mes o un año concretos, también futuros', () => {
    expect(resolvePeriod({ periodo: '2027-01' }, t)).toMatchObject({
      key: '2027-01',
      label: 'enero de 2027',
      from: '2027-01-01',
      to: '2027-01-31',
      previous: { from: '2026-12-01', to: '2026-12-31' },
    })
    expect(resolvePeriod({ periodo: '2027' }, t)).toMatchObject({ from: '2027-01-01', to: '2027-12-31' })
    expect(resolvePeriod({ periodo: '2026-13' }, t).key).toBe('mes')
  })
  it('últimos 3 y 6 meses incluyen el actual; año anterior', () => {
    expect(resolvePeriod({ periodo: '3m' }, t)).toMatchObject({ from: '2026-10-01', to: '2026-12-31' })
    expect(resolvePeriod({ periodo: '6m' }, t)).toMatchObject({ from: '2026-07-01', to: '2026-12-31' })
    expect(resolvePeriod({ periodo: 'anio-anterior' }, t)).toMatchObject({ from: '2025-01-01', to: '2025-12-31' })
  })
  it('título y años sin fechas escritas a mano', () => {
    expect(periodTitle(resolvePeriod({}, t))).toBe('Diciembre 2026')
    expect(periodTitle(resolvePeriod({ periodo: '2027' }, t))).toBe('Año 2027')
    expect(periodTitle(resolvePeriod({ periodo: '3m' }, t))).toBe('Últimos 3 meses')
    expect(yearOptions({ min: 2025, max: 2026 }, t)).toEqual([2025, 2026, 2027])
    expect(yearOptions(null, '2031-01-01')).toEqual([2031, 2032])
  })
})

describe('tasas que se proponen', () => {
  const r = (id: string, base: string, quote: string, effective_date: string) => ({
    id,
    base,
    quote,
    rate: '26',
    effective_date,
    source: 'manual',
  })
  const rates = [
    r('dic', 'USD', 'HNL', '2026-12-20'),
    r('eur', 'EUR', 'USD', '2026-12-01'),
    r('nov', 'HNL', 'USD', '2026-11-02'),
  ]
  it('solo las que existían en la fecha, en cualquier sentido, y conserva la elegida', () => {
    expect(ratesFor(rates, 'HNL', 'USD', '2026-12-26').map((x) => x.id)).toEqual(['dic', 'nov'])
    expect(ratesFor(rates, 'USD', 'HNL', '2026-12-01').map((x) => x.id)).toEqual(['nov'])
    expect(ratesFor(rates, 'USD', 'HNL', '2026-12-01', 'dic').map((x) => x.id)).toEqual(['dic', 'nov'])
  })
  it('A10: a partir de 7 días se muestra como no actualizada', () => {
    expect(rateAge('2026-12-19', '2026-12-26')).toBe(7)
    expect(isStaleRate('2026-12-19', '2026-12-26')).toBe(false)
    expect(isStaleRate('2026-12-18', '2026-12-26')).toBe(true)
  })
})

describe('período de servicio en una tabla', () => {
  it('acorta el mes completo y conserva los límites cuando no lo es', () => {
    expect(shortRange('2026-12-01', '2026-12-31')).toBe('Dic 2026')
    expect(shortRange('2028-02-01', '2028-02-29')).toBe('Feb 2028')
    expect(shortRange('2026-12-01', '2026-12-15')).toBe('1–15 dic 2026')
    expect(shortRange('2026-12-15', '2026-12-15')).toBe('15 dic 2026')
    expect(shortRange('2026-11-15', '2026-12-14')).toBe('15 nov – 14 dic 2026')
    expect(shortRange('2026-12-15', '2027-01-14')).toBe('15 dic 2026 – 14 ene 2027')
    expect(shortRange(null, '2026-12-31')).toBeNull()
  })
})
