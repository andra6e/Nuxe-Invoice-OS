import { describe, expect, it } from 'vitest'
import { formatDateTime } from '@/lib/format'
import { safeUrl } from '@/lib/invoice-document'
import { portalHref, portalParams } from '@/lib/portal'

describe('filtros del portal', () => {
  it('ignora valores que no sirven', () => {
    expect(portalParams({ estado: 'draft', cliente: 'x', pagina: '-2' })).toEqual({
      estado: 'all',
      cliente: undefined,
      pagina: 1,
    })
    expect(portalParams({ estado: 'overdue', pagina: '3' })).toMatchObject({ estado: 'overdue', pagina: 3 })
  })

  it('arma enlaces sin parámetros vacíos', () => {
    expect(portalHref('/portal', { estado: 'paid', cliente: undefined })).toBe('/portal?estado=paid')
    expect(portalHref('/portal', {})).toBe('/portal')
  })

  it('una entrega solo se enlaza si es https', () => {
    expect(safeUrl('https://drive.google.com/x')).toBe('https://drive.google.com/x')
    for (const bad of ['javascript:alert(1)', 'http://x.com', 'https://x.com/"><script>', null])
      expect(safeUrl(bad)).toBeNull()
  })
})

describe('fecha con hora', () => {
  it('usa la zona de la organización y el mismo texto en servidor y navegador', () => {
    expect(formatDateTime('2026-12-26T20:05:00Z')).toBe('26 dic 2026, 2:05 p. m.')
    expect(formatDateTime('2026-12-26T06:00:00Z')).toBe('26 dic 2026, 12:00 a. m.')
    expect(formatDateTime('2026-12-26T03:09:00Z', 'Europe/Madrid')).toBe('26 dic 2026, 4:09 a. m.')
    expect(formatDateTime('no')).toBe('—')
  })
})
