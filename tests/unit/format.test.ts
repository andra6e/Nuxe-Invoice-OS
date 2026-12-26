import { describe, expect, it } from 'vitest'
import { formatDate, formatMoney, formatRate } from '@/lib/format'
import { initials } from '@/lib/utils'

describe('formatMoney', () => {
  it('USD con símbolo y dos decimales', () => {
    expect(formatMoney(1234.5, 'USD')).toBe('$1,234.50')
    expect(formatMoney('375', 'USD')).toBe('$375.00')
  })
  it('HNL siempre como «L 1,234.50»', () => {
    expect(formatMoney(1234.5, 'HNL')).toBe('L 1,234.50')
    expect(formatMoney(0, 'HNL')).toBe('L 0.00')
  })
  it('negativos conservan el signo', () => {
    expect(formatMoney(-8500, 'USD')).toBe('-$8,500.00')
  })
  it('sin dato no es cero', () => {
    expect(formatMoney(null, 'USD')).toBe('—')
    expect(formatMoney('', 'USD')).toBe('—')
    expect(formatMoney('abc', 'USD')).toBe('—')
  })
  it('compacto para KPI', () => {
    expect(formatMoney(1_200_000, 'USD', { compact: true })).toBe('$1.2M')
  })
})

describe('formatDate', () => {
  it('fecha civil sin desplazamiento de zona', () => {
    expect(formatDate('2026-12-08')).toBe('08 dic 2026')
    expect(formatDate('2027-01-01')).toBe('01 ene 2027')
  })
  it('valores vacíos o inválidos', () => {
    expect(formatDate(null)).toBe('—')
    expect(formatDate('ayer')).toBe('—')
  })
})

describe('formatRate', () => {
  it('hasta 6 decimales sin ceros de relleno innecesarios', () => {
    expect(formatRate('26.2500000000')).toBe('26.25')
    expect(formatRate(0.0381234567)).toBe('0.038123')
  })
})

describe('initials', () => {
  it('nombre, correo y vacío', () => {
    expect(initials('Diego Andrade')).toBe('DA')
    expect(initials('ana.perez@x.com')).toBe('AP')
    expect(initials('equipo@x.com')).toBe('EQ')
    expect(initials('')).toBe('?')
  })
})
