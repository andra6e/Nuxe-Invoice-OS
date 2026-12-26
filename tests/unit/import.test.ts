// Fase 10: lectura de archivos, asignación de columnas y normalización. Lo dudoso no se adivina: se deja para que falle.
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  autoMap,
  guessKind,
  IMPORT_KINDS,
  importReportCsv,
  KIND_FILE,
  missingColumns,
  parseAmount,
  parseCsv,
  parseDate,
  parseMonth,
  templateCsv,
  toImportRows,
} from '@/lib/import'

describe('CSV', () => {
  it('lee comillas, saltos de línea dentro de una celda, BOM y filas vacías con su número de fila', () => {
    const f = parseCsv('\uFEFFNombre,Notas\r\n"Ana ""La"" Ruiz","a, b\nc"\r\n\r\nLuis,\r\n')
    expect(f.headers).toEqual(['Nombre', 'Notas'])
    expect(f.rows).toEqual([
      { n: 2, cells: ['Ana "La" Ruiz', 'a, b\nc'] },
      { n: 4, cells: ['Luis', ''] },
    ])
  })
  it('reconoce el punto y coma, aunque haya comas dentro de los encabezados citados', () => {
    expect(parseCsv('"a,b,c,d";x\n1;2').rows[0]!.cells).toEqual(['1', '2'])
  })
  it('avisa si el archivo está cortado', () => {
    expect(() => parseCsv('a,b\n"sin cerrar,1')).toThrow('comillas sin cerrar')
  })
})

describe('valores', () => {
  it.each([
    ['$1,512.00', '1512.00'],
    ['1.512,50', '1512.50'],
    ['1,512', '1512'],
    ['12,5', '12.5'],
    ['L 1,200.10', '1200.10'],
    ['80 USD', '80'],
    ['US$45.00', '45.00'],
    ['US$', ''],
    ['-5', '-5'],
    ['doce', 'doce'],
    ['1.2.3', '1.2.3'],
  ])('importe %s → %s', (a, b) => expect(parseAmount(a)).toBe(b))

  it.each([
    ['2026-05-02', '2026-05-02'],
    ['2026/5/2 14:30', '2026-05-02'],
    ['05/02/2026', '2026-02-05'],
    ['May 2, 2026', '2026-05-02'],
    ['December 17, 2025 1:19 AM', '2025-12-17'],
    ['2 de mayo de 2026', '2026-05-02'],
    ['2 may', '2 may'],
    ['mañana', 'mañana'],
  ])('fecha %s → %s', (a, b) => expect(parseDate(a)).toBe(b))

  it('el orden mes/día se elige, no se adivina', () => expect(parseDate('05/02/2026', 'mdy')).toBe('2026-05-02'))

  it('mes de servicio', () => {
    expect(parseMonth('2026-02')).toEqual({ start: '2026-02-01', end: '2026-02-28' })
    expect(parseMonth('2026 Abr (https://www.notion.so/x)')).toEqual({ start: '2026-04-01', end: '2026-04-30' })
    expect(parseMonth('2026-13')).toBeNull()
    expect(parseMonth('abril')).toBeNull()
  })
})

describe('columnas', () => {
  it('cada plantilla se reconoce entera y su ejemplo se convierte sin perder nada', () => {
    for (const k of IMPORT_KINDS) {
      const f = parseCsv(templateCsv(k))
      expect(guessKind(`plantilla-${KIND_FILE[k]}.csv`, f.headers)).toBe(k)
      expect(guessKind('datos.csv', f.headers)).toBe(k)
      const map = autoMap(k, f.headers)
      expect(missingColumns(k, map)).toEqual([])
      expect(Object.keys(map).length).toBe(f.headers.length)
    }
  })

  it('normaliza estado, tipo, moneda y mes, y conserva la fila original', () => {
    const f = parseCsv(
      'Número,Cliente,Estado,Mes de servicio,Moneda,Total\nINV-1,Agencia Norte (https://www.notion.so/a?p=1),Pagada,2026-04,usd,"$1,000.00"',
    )
    expect(toImportRows('invoice', f, autoMap('invoice', f.headers))).toEqual([
      {
        n: 2,
        raw: {
          Número: 'INV-1',
          Cliente: 'Agencia Norte (https://www.notion.so/a?p=1)',
          Estado: 'Pagada',
          'Mes de servicio': '2026-04',
          Moneda: 'usd',
          Total: '$1,000.00',
        },
        number: 'INV-1',
        client: 'Agencia Norte',
        status: 'issued',
        period_start: '2026-04-01',
        period_end: '2026-04-30',
        currency: 'USD',
        total: '1000.00',
      },
    ])
  })

  it('el enlace de Drive pasa exactamente igual', () => {
    const url = 'https://drive.google.com/drive/folders/1AbC?usp=sharing&x=%20y(1)'
    const f = parseCsv(`Invoice,Name,Price,Link\nINV-1,Reel,10,${url}`)
    expect(toImportRows('line', f, autoMap('line', f.headers))[0]).toMatchObject({ drive_url: url, unit_price: '10' })
  })

  it('un estado o un mes que no se reconoce llega tal cual, para que la base lo rechace', () => {
    const f = parseCsv('Número,Cliente,Estado,Mes\nINV-1,A,Quizás,abril')
    expect(toImportRows('invoice', f, autoMap('invoice', f.headers))[0]).toMatchObject({
      status: 'Quizás',
      period_start: 'abril',
    })
  })
})

it('el informe CSV neutraliza fórmulas y compara origen con sistema', () => {
  const x = { currency: 'USD', total: '10.00', system_total: '0.00', balance: '1.00', system_balance: '0.00' }
  const csv = importReportCsv({
    reconciliation: {
      totals: [],
      clients: [],
      months: [],
      expenses: [],
      differences: [{ ...x, number: 'INV-1', client: 'A' }],
    },
    issues: [{ kind: 'client', row: 3, ref: '=1+1', outcome: 'failed', message: 'Falta algo' }],
  })
  expect(csv).toContain('Facturas con diferencias,INV-1 · A,USD,10.00,0.00,1.00,0.00')
  expect(csv).toContain("No entró,Clientes,3,'=1+1,Falta algo")
})

describe('scripts/notion-lines.mjs', () => {
  it('une las líneas a su factura, y deja fuera las que no suman el total', () => {
    const dir = mkdtempSync(join(tmpdir(), 'notion-'))
    try {
      const root = join(dir, 'export', 'NUXE Invoices')
      const page = (name: string, props: string, lines?: string) => {
        writeFileSync(join(root, `${name}.md`), `# Factura\n\n${props}\n\nTexto\n`)
        if (lines === undefined) return
        mkdirSync(join(root, name.replace(/ [0-9a-f]{32}$/, '')), { recursive: true })
        writeFileSync(join(root, name.replace(/ [0-9a-f]{32}$/, ''), 'Intranet Invoice Products (1) 0.csv'), lines)
      }
      mkdirSync(root, { recursive: true })
      const id = 'a'.repeat(32)
      page(
        `Uno ${id}`,
        'ID: FAC-155\nTotal: 30',
        '\uFEFFName,Qty,Price,Link\n"Reel, 1",1,$10.00,https://drive.google.com/a?b=1\nReel 2,2,$10.00,',
      )
      page(`Dos ${id}`, 'ID: FAC-48\nTotal: 80', 'Name,Qty,Price,Link\nReel,1,79,')
      page(`Tres ${id}`, 'ID: FAC-60\nTotal: 5')
      writeFileSync(join(dir, 'facturas.csv'), 'Número,Total\nINV-155,30.00\nINV-048,80.00\nINV-060,5.00\n')
      writeFileSync(
        join(dir, 'lineas.csv'),
        'Factura,Descripción,Cantidad,Precio,Notas\nINV-155,Edición,1,30.00,\nINV-060,Edición,1,5.00,\n',
      )
      const out = execFileSync(
        'node',
        ['scripts/notion-lines.mjs', join(dir, 'export'), join(dir, 'facturas.csv'), dir],
        { encoding: 'utf8' },
      )
      const csv = parseCsv(readFileSync(join(dir, 'lineas-notion.csv'), 'utf8'))
      expect(
        toImportRows('line', csv, autoMap('line', csv.headers)).map((r) => ({ ...r, raw: undefined, n: undefined })),
      ).toEqual([
        {
          invoice: 'INV-155',
          description: 'Reel, 1',
          quantity: '1',
          unit_price: '10.00',
          drive_url: 'https://drive.google.com/a?b=1',
        },
        { invoice: 'INV-155', description: 'Reel 2', quantity: '2', unit_price: '10.00' },
        { invoice: 'INV-060', description: 'Edición', quantity: '1', unit_price: '5.00' },
      ])
      expect(out).toContain('INV-048: las líneas suman 79.00 y la factura es de 80.00')
      expect(out).toContain('INV-060: sin líneas en la exportación')
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('sin el número en la página lo busca en la tabla general, y no elige entre dos facturas iguales', () => {
    const dir = mkdtempSync(join(tmpdir(), 'notion-'))
    try {
      const root = join(dir, 'export', 'Invoices')
      mkdirSync(root, { recursive: true })
      const page = (title: string, hash: string, folder: string, client: string, lines: string) => {
        writeFileSync(
          join(root, `${title} ${hash}.md`),
          `# ${title} \n\nClient: ${client}\nTotal: $10.00\nStatus: Paid\n`,
        )
        mkdirSync(join(root, folder))
        writeFileSync(join(root, folder, 'Untitled_all.csv'), lines)
      }
      const hash = (x: string) => x.repeat(16)
      // Títulos repetidos: los distingue el cliente, y la segunda carpeta lleva el identificador abreviado.
      page(
        'Factura',
        hash('1a'),
        'Factura',
        'Norte',
        'Titulo,Cantidad,Precio,Link Drive\nUno,1,$10.00,https://a.b/1\nRegalo,,,',
      )
      page(
        'Factura',
        hash('2b'),
        'Factura 2b2b-2b2b',
        'Sur',
        'Title,Price,Qty,Total,URL\nDos,$10.00,1,$10.00,\nExtra,,,$0.00,\n,,,$0.00,',
      )
      page('Igual', hash('3c'), 'Igual', 'Norte', 'Name,Qty,Price\nX,1,10')
      page('Igual', hash('4d'), 'Igual 4d4d-4d4d', 'Norte', 'Name,Qty,Price\nY,1,10')
      const listing =
        'Name,Client,ID,Status,Total\n"Factura ",Norte,FAC-1,Paid,$10.00\nFactura,Sur,FAC-2,Paid,$10.00\n' +
        'Igual,Norte,FAC-3,Paid,$10.00\nIgual,Norte,FAC-4,Paid,$10.00\n'
      writeFileSync(join(dir, 'export', 'Invoices_all.csv'), listing)
      writeFileSync(join(root, 'Vista.csv'), listing) // la misma tabla, enlazada desde otra página
      writeFileSync(
        join(dir, 'facturas.csv'),
        'Número,Total\nINV-001,10.00\nINV-002,10.00\nINV-003,10.00\nINV-004,10.00\n',
      )
      const args = ['scripts/notion-lines.mjs', join(dir, 'export'), join(dir, 'facturas.csv'), dir]
      const out = execFileSync('node', args, { encoding: 'utf8' })
      expect(readFileSync(join(dir, 'lineas-notion.csv'), 'utf8').split('\r\n').slice(1, -1)).toEqual([
        'INV-002,Dos,1,10.00,',
        'INV-002,Extra,1,0,',
      ])
      expect(out).toContain('INV-001: hay una cantidad o un precio vacío o ilegible')
      expect(out).toContain('«Igual»: puede ser FAC-3 o FAC-4')
      expect(out).toContain('INV-003: sin líneas en la exportación')
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })
})
