// Saca las líneas (con sus enlaces de Drive) de las facturas de una exportación de Notion «Markdown & CSV» con
// subpáginas. En Notion cada factura es una página con «ID: FAC-155» y, dentro, su propia tabla de productos.
//
//   node scripts/notion-lines.mjs <carpeta exportada> <facturas.csv> [carpeta de salida]
//
// facturas.csv es el del origen (columnas Número y Total). Escribe lineas-notion.csv, listo para importar, con las
// facturas cuyas líneas suman exactamente su total; las demás se listan con el motivo y no se inventa nada. Si junto a
// facturas.csv está lineas.csv (el de la v1), las que falten conservan ahí sus líneas y basta con importar un archivo.
// Los datos son reales: guárdalos en imports/ (ignorada por git), nunca en el repositorio.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

const [source, invoicesFile, out = '.'] = process.argv.slice(2)
if (!source || !invoicesFile) {
  console.error('Uso: node scripts/notion-lines.mjs <carpeta exportada> <facturas.csv> [carpeta de salida]')
  process.exit(1)
}

function parse(text) {
  const rows = [[]]
  let cell = ''
  let quoted = false
  const s = text.replace(/^\uFEFF/, '')
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if (quoted) {
      if (c !== '"') cell += c
      else if (s[i + 1] === '"') cell += s[++i]
      else quoted = false
    } else if (c === '"') quoted = true
    else if (c === ',' || c === '\n') {
      rows.at(-1).push(cell.replace(/\r$/, ''))
      cell = ''
      if (c === '\n') rows.push([])
    } else cell += c
  }
  rows.at(-1).push(cell)
  const [head, ...rest] = rows.filter((r) => r.some((c) => c.trim()))
  return rest.map((r) => Object.fromEntries((head ?? []).map((h, i) => [h.trim(), (r[i] ?? '').trim()])))
}
const quote = (v) => (/[",\r\n]/.test(v) ? `"${v.replaceAll('"', '""')}"` : v)
const amount = (v) => v.replace(/[^\d.,-]/g, '').replace(/,(?=\d{3}(\D|$))/g, '')
/** Milésimas de céntimo en enteros: cantidad con 3 decimales × precio con 2. */
const scaled = (v, d) => {
  const m = /^(\d+)(?:\.(\d+))?$/.exec(v)
  if (!m || (m[2] ?? '').replace(/0+$/, '').length > d) return null
  return BigInt(m[1] + (m[2] ?? '').slice(0, d).padEnd(d, '0'))
}
const money = (n) => `${n / 100000n}.${String((n % 100000n) / 1000n).padStart(2, '0')}`

const totals = new Map(
  parse(readFileSync(invoicesFile, 'utf8')).map((r) => [
    Number(/(\d+)$/.exec(r['Número'])?.[1]),
    { number: r['Número'], total: r.Total },
  ]),
)

/** Notion corta los nombres largos y les añade un identificador: la carpeta de una página comparte su comienzo. */
const entries = readdirSync(source, { recursive: true, withFileTypes: true })
const pages = new Map()
for (const e of entries) {
  if (!e.isFile() || !e.name.endsWith('.md')) continue
  const id = /^ID: (?:FAC-)?0*(\d+)\s*$/m.exec(readFileSync(join(e.parentPath, e.name), 'utf8'))
  if (!id) continue
  const base = join(e.parentPath, e.name.slice(0, -3))
  pages.set(base, Number(id[1]))
  // La carpeta puede llevar el identificador de Notion o no, según la versión de la exportación.
  const bare = base.replace(/ [0-9a-f]{32}$/, '')
  pages.set(bare, pages.has(bare) && pages.get(bare) !== Number(id[1]) ? null : Number(id[1]))
}

const found = new Map()
const problems = []
for (const e of entries) {
  // «_all» repite la tabla completa sin los filtros de la vista: se prefiere.
  if (!e.isFile() || !e.name.endsWith('.csv')) continue
  const twin = e.name.replace(/\.csv$/, '_all.csv')
  if (entries.some((x) => x.parentPath === e.parentPath && x.name === twin)) continue
  const rows = parse(readFileSync(join(e.parentPath, e.name), 'utf8'))
  if (!rows.length || !('Name' in rows[0]) || !('Price' in rows[0])) continue
  if (!pages.has(e.parentPath)) continue
  const id = pages.get(e.parentPath)
  if (id === null)
    problems.push(`${e.parentPath}: hay dos facturas con ese nombre de página y no se sabe de cuál son las líneas`)
  else found.set(id, [...(found.get(id) ?? []), ...rows])
}

const lines = []
const done = new Set()
for (const [id, inv] of [...totals].sort((a, b) => a[0] - b[0])) {
  const rows = found.get(id)
  if (!rows) {
    problems.push(`${inv.number}: sin líneas en la exportación`)
    continue
  }
  const parts = rows.map((r) => [scaled(amount(r.Qty || '1'), 3), scaled(amount(r.Price), 2)])
  if (parts.some(([q, p]) => q === null || p === null)) {
    problems.push(`${inv.number}: hay una cantidad o un precio vacío o ilegible`)
    continue
  }
  const sum = parts.reduce((n, [q, p]) => n + q * p, 0n)
  const total = scaled(amount(inv.total), 2)
  if (total === null || sum !== total * 1000n) {
    problems.push(`${inv.number}: las líneas suman ${money(sum)} y la factura es de ${inv.total}`)
    continue
  }
  done.add(id)
  for (const r of rows)
    lines.push([inv.number, r.Name || 'Sin descripción', amount(r.Qty || '1'), amount(r.Price), r.Link ?? ''])
}

const fromNotion = lines.length
const previous = join(dirname(invoicesFile), 'lineas.csv')
if (existsSync(previous))
  for (const r of parse(readFileSync(previous, 'utf8')))
    if (!done.has(Number(/(\d+)$/.exec(r.Factura)?.[1])))
      lines.push([r.Factura, r['Descripción'], r.Cantidad ?? '1', r.Precio, r['Enlace de Drive'] ?? '', r.Notas ?? ''])

const file = join(out, 'lineas-notion.csv')
const head = ['Factura', 'Descripción', 'Cantidad', 'Precio', 'Enlace de Drive', 'Notas']
writeFileSync(
  file,
  '\uFEFF' + [head, ...lines].map((r) => r.map((v) => quote(v ?? '')).join(',')).join('\r\n') + '\r\n',
)
console.log(
  `${done.size} de ${totals.size} facturas con sus líneas de Notion (${fromNotion}), ${lines.length - fromNotion} líneas de lineas.csv → ${file}`,
)
if (problems.length) console.log(`\nSin líneas de Notion (${problems.length}):\n- ${problems.join('\n- ')}`)
