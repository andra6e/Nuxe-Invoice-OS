import { inflateRawSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import { EXPORT_COLUMNS, exportValue } from '@/lib/exports'
import { columnName, excelDate, toXlsx, type Sheet } from '@/lib/xlsx'

/** Lee el ZIP por su directorio central, como Excel. */
function unzip(bytes: Uint8Array) {
  const b = Buffer.from(bytes)
  const end = b.length - 22
  expect(b.readUInt32LE(end)).toBe(0x06054b50)
  const files: Record<string, string> = {}
  let at = b.readUInt32LE(end + 16)
  for (let n = b.readUInt16LE(end + 10); n > 0; n--) {
    expect(b.readUInt32LE(at)).toBe(0x02014b50)
    const size = b.readUInt32LE(at + 20)
    const nameLength = b.readUInt16LE(at + 28)
    const local = b.readUInt32LE(at + 42)
    const name = b.toString('utf8', at + 46, at + 46 + nameLength)
    expect(b.readUInt32LE(local)).toBe(0x04034b50)
    const start = local + 30 + b.readUInt16LE(local + 26)
    files[name] = inflateRawSync(b.subarray(start, start + size)).toString('utf8')
    at += 46 + nameLength
  }
  return files
}

const sheet = (rows: Sheet['rows']): Sheet => ({
  name: 'Prueba',
  columns: [{ label: 'Texto' }, { label: 'Importe', type: 'money' }, { label: 'Fecha', type: 'date' }],
  rows,
})

describe('Excel propio', () => {
  it('guarda números y fechas con su tipo y conserva el importe exacto', () => {
    const xml = unzip(toXlsx([sheet([['Ñandú & <Co>', '1234.50', '2027-01-15']])]))['xl/worksheets/sheet1.xml']!
    expect(xml).toContain('Ñandú &amp; &lt;Co&gt;')
    expect(xml).toContain('<c r="B2" s="1"><v>1234.50</v></c>')
    expect(xml).toContain(`<c r="C2" s="4"><v>${excelDate('2027-01-15')}</v></c>`)
    expect(excelDate('2027-01-01')).toBe(46388)
  })

  it('un texto que parece fórmula se queda en texto', () => {
    const xml = unzip(toXlsx([sheet([['=HYPERLINK("http://x")', '=1+1', null]])]))['xl/worksheets/sheet1.xml']!
    expect(xml).not.toContain('<f>')
    expect(xml).toContain('t="inlineStr"><is><t xml:space="preserve">=1+1')
  })

  it('nombra las hojas sin signos prohibidos ni repetidos', () => {
    const book = unzip(
      toXlsx([
        { ...sheet([]), name: 'A/B' },
        { ...sheet([]), name: 'A B' },
      ]),
    )['xl/workbook.xml']!
    expect(book).toContain('name="A B"')
    expect(book).toContain('name="A B 2"')
    expect([columnName(0), columnName(25), columnName(26), columnName(52)]).toEqual(['A', 'Z', 'AA', 'BA'])
  })
})

describe('columnas de las exportaciones', () => {
  it('cada archivo lleva moneda, estado e identificador, sin columnas repetidas', () => {
    for (const [kind, columns] of Object.entries(EXPORT_COLUMNS)) {
      const keys = columns.map(([k]) => k)
      expect(new Set(keys).size, kind).toBe(keys.length)
      expect(keys, kind).toContain('status')
      expect(
        keys.some((k) => k.includes('currency')),
        kind,
      ).toBe(true)
      expect(
        keys.some((k) => k === 'id' || k === 'invoice_id'),
        kind,
      ).toBe(true)
    }
    expect(exportValue('status', 'draft')).toBe('Sin enviar')
    expect(exportValue('client', 'draft')).toBe('draft')
  })
})
