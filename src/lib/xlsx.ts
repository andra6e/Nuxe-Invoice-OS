import { crc32, deflateRawSync } from 'node:zlib'

/**
 * Libro de Excel sin dependencias: hojas con encabezado fijo, filtros y tipos reales (números, fechas), para sumar y
 * ordenar sin limpiar nada. Los textos van como texto en línea: nunca se interpretan como fórmulas (X17).
 */
export type CellType = 'text' | 'money' | 'number' | 'rate' | 'date' | 'datetime'
export type Cell = string | number | boolean | null | undefined
export type Sheet = { name: string; columns: { label: string; type?: CellType; width?: number }[]; rows: Cell[][] }

// Orden de <cellXfs> en styles.xml.
const STYLE: Record<CellType | 'head', number> = {
  text: 0,
  money: 1,
  number: 2,
  rate: 3,
  date: 4,
  datetime: 5,
  head: 6,
}
const WIDTH: Record<CellType, number> = { text: 22, money: 14, number: 11, rate: 13, date: 12, datetime: 18 }
const NUMERIC = /^-?\d{1,15}(\.\d+)?$/
const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
const MAIN = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'

const esc = (s: string) =>
  s
    // Caracteres de control que XML no admite.
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

export function columnName(i: number): string {
  return i < 26 ? String.fromCharCode(65 + i) : columnName(Math.floor(i / 26) - 1) + String.fromCharCode(65 + (i % 26))
}

/** Días desde el 30 dic 1899, la cuenta de Excel. Una fecha es un día civil: sin zona horaria. */
export function excelDate(iso: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso)
  if (!m || Number(m[1]) < 1900) return null
  return Math.round((Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) - Date.UTC(1899, 11, 30)) / 86_400_000)
}

function cell(ref: string, value: Cell, type: CellType): string {
  if (value === null || value === undefined || value === '') return ''
  const text = typeof value === 'boolean' ? (value ? 'Sí' : 'No') : String(value)
  if (type === 'date') {
    const day = excelDate(text)
    if (day !== null) return `<c r="${ref}" s="${STYLE.date}"><v>${day}</v></c>`
  } else if (type === 'datetime') {
    const day = excelDate(text)
    const t = /T(\d{2}):(\d{2})/.exec(text)
    if (day !== null && t)
      return `<c r="${ref}" s="${STYLE.datetime}"><v>${(day + (Number(t[1]) * 60 + Number(t[2])) / 1440).toFixed(6)}</v></c>`
  } else if (type !== 'text' && NUMERIC.test(text)) {
    // El importe pasa tal como llegó de la base, sin convertirlo a coma flotante aquí.
    return `<c r="${ref}" s="${STYLE[type]}"><v>${text}</v></c>`
  }
  return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${esc(text.slice(0, 32_000))}</t></is></c>`
}

function sheetXml({ columns, rows }: Sheet): string {
  const last = columnName(columns.length - 1)
  const head = columns
    .map((c, i) => `<c r="${columnName(i)}1" s="${STYLE.head}" t="inlineStr"><is><t>${esc(c.label)}</t></is></c>`)
    .join('')
  const body = rows
    .map(
      (r, n) =>
        `<row r="${n + 2}">${columns.map((c, i) => cell(`${columnName(i)}${n + 2}`, r[i], c.type ?? 'text')).join('')}</row>`,
    )
    .join('')
  return (
    `${XML}<worksheet xmlns="${MAIN}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>` +
    `<cols>${columns.map((c, i) => `<col min="${i + 1}" max="${i + 1}" width="${c.width ?? WIDTH[c.type ?? 'text']}" customWidth="1"/>`).join('')}</cols>` +
    `<sheetData><row r="1">${head}</row>${body}</sheetData><autoFilter ref="A1:${last}${rows.length + 1}"/></worksheet>`
  )
}

/** Nombre de hoja válido: sin los signos prohibidos, hasta 31 caracteres y sin repetir. */
function sheetNames(sheets: Sheet[]) {
  const used = new Set<string>()
  return sheets.map((s) => {
    const base =
      s.name
        .replace(/[[\]:*?/\\]/g, ' ')
        .trim()
        .slice(0, 28) || 'Hoja'
    let name = base
    for (let n = 2; used.has(name.toLowerCase()); n++) name = `${base} ${n}`
    used.add(name.toLowerCase())
    return name
  })
}

const STYLES =
  `${XML}<styleSheet xmlns="${MAIN}"><numFmts count="4"><numFmt numFmtId="164" formatCode="#,##0.00;[Red]-#,##0.00"/><numFmt numFmtId="165" formatCode="0.00####"/><numFmt numFmtId="166" formatCode="yyyy\\-mm\\-dd"/><numFmt numFmtId="167" formatCode="yyyy\\-mm\\-dd\\ hh:mm"/></numFmts>` +
  `<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts>` +
  `<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF1C1C1F"/></patternFill></fill></fills>` +
  `<borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="7">` +
  [0, 164, 0, 165, 166, 167].map((f) => `<xf numFmtId="${f}" applyNumberFormat="1" xfId="0"/>`).join('') +
  `<xf fontId="1" fillId="2" applyFont="1" applyFill="1" xfId="0"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`

export function toXlsx(sheets: Sheet[]): Uint8Array<ArrayBuffer> {
  const names = sheetNames(sheets)
  const type = (part: string, kind: string) =>
    `<Override PartName="${part}" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.${kind}+xml"/>`
  return zip([
    [
      '[Content_Types].xml',
      `${XML}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${type('/xl/workbook.xml', 'sheet.main')}${type('/xl/styles.xml', 'styles')}${sheets.map((_, i) => type(`/xl/worksheets/sheet${i + 1}.xml`, 'worksheet')).join('')}</Types>`,
    ],
    [
      '_rels/.rels',
      `${XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    ],
    [
      'xl/workbook.xml',
      `${XML}<workbook xmlns="${MAIN}" xmlns:r="${REL}"><sheets>${names.map((n, i) => `<sheet name="${esc(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`,
    ],
    [
      'xl/_rels/workbook.xml.rels',
      `${XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${REL}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="${REL}/styles" Target="styles.xml"/></Relationships>`,
    ],
    ['xl/styles.xml', STYLES],
    ...sheets.map((s, i) => [`xl/worksheets/sheet${i + 1}.xml`, sheetXml(s)] as [string, string]),
  ])
}

/** ZIP mínimo: cada archivo comprimido, su directorio central y el cierre. Fecha fija: el mismo contenido da el mismo archivo. */
function zip(files: [name: string, content: string][]): Uint8Array<ArrayBuffer> {
  const local: Buffer[] = []
  const central: Buffer[] = []
  let offset = 0
  for (const [name, content] of files) {
    const path = Buffer.from(name)
    const raw = Buffer.from(content)
    const data = deflateRawSync(raw)
    // Común a los dos encabezados: versión, UTF-8, deflate, hora, fecha (1 ene 1980), CRC, tamaños y largo del nombre.
    const meta = Buffer.alloc(26)
    meta.writeUInt16LE(20, 0)
    meta.writeUInt16LE(0x0800, 2)
    meta.writeUInt16LE(8, 4)
    meta.writeUInt16LE(0x21, 8)
    meta.writeUInt32LE(crc32(raw), 10)
    meta.writeUInt32LE(data.length, 14)
    meta.writeUInt32LE(raw.length, 18)
    meta.writeUInt16LE(path.length, 22)
    local.push(Buffer.from([0x50, 0x4b, 3, 4]), meta, path, data)
    const tail = Buffer.alloc(14)
    tail.writeUInt32LE(offset, 10)
    central.push(Buffer.from([0x50, 0x4b, 1, 2, 20, 0]), meta, tail, path)
    offset += 30 + path.length + data.length
  }
  const dir = Buffer.concat(central)
  const end = Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50, 0)
  end.writeUInt16LE(files.length, 8)
  end.writeUInt16LE(files.length, 10)
  end.writeUInt32LE(dir.length, 12)
  end.writeUInt32LE(offset, 16)
  return new Uint8Array(Buffer.concat([...local, dir, end]))
}
