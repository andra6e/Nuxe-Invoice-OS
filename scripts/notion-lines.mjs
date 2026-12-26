// Saca las líneas (con sus enlaces de Drive) de las facturas de una exportación de Notion «Markdown & CSV» con
// subpáginas. En Notion cada factura es una página y, dentro, su propia tabla de productos. El número (FAC-155) está en
// la página («ID: FAC-155») o, si la vista no lo muestra, en la tabla general de facturas (columnas Name e ID).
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

const entries = readdirSync(source, { recursive: true, withFileTypes: true })
const files = (ext) => entries.filter((e) => e.isFile() && e.name.endsWith(ext))
const read = (e) => readFileSync(join(e.parentPath, e.name), 'utf8')
const idOf = (v) => Number(/^(?:FAC-)?0*(\d+)$/.exec((v ?? '').trim())?.[1]) || null
// «_all» repite la tabla completa sin los filtros de la vista: se prefiere.
const tables = files('.csv').filter(
  (e) => !entries.some((x) => x.parentPath === e.parentPath && x.name === e.name.replace(/\.csv$/, '_all.csv')),
)

const listed = tables
  .map((e) => parse(read(e)))
  .filter((rows) => rows.length && 'Name' in rows[0] && 'ID' in rows[0])
  .flat()

/** Carpeta de cada página → número de factura; null si dos facturas distintas caben en la misma carpeta. */
const pages = new Map()
const problems = []
const claim = (path, id) => pages.set(path, pages.has(path) && pages.get(path) !== id ? null : id)
for (const e of files('.md')) {
  const text = read(e)
  const field = (name) => new RegExp(`^${name}: (.*)$`, 'm').exec(text)?.[1].trim() ?? ''
  let id = idOf(field('ID'))
  if (!id) {
    const title = /^# (.*)$/m.exec(text)?.[1].trim()
    // Con títulos repetidos decide el cliente, el total y el estado; si aun así hay varias, no se elige ninguna.
    let rows = title ? listed.filter((r) => r.Name === title) : []
    for (const f of ['Client', 'Total', 'Status'])
      if (rows.length > 1) rows = rows.filter((r) => (r[f] ?? '') === field(f))
    // La tabla general sale repetida, una vez por cada vista enlazada.
    rows = rows.filter((r, i) => rows.findIndex((x) => x.ID === r.ID) === i)
    if (rows.length > 1)
      problems.push(`«${title}»: puede ser ${rows.map((r) => r.ID).join(' o ')} y no se sabe de cuál son las líneas`)
    if (rows.length !== 1) continue
    id = idOf(rows[0].ID)
    if (!id) continue
  }
  // La carpeta de la página se llama igual, con el identificador de Notion entero, abreviado (2c4c-da70) o sin él.
  const base = join(e.parentPath, e.name.slice(0, -3))
  const hash = / ([0-9a-f]{32})$/.exec(base)?.[1]
  const bare = hash ? base.slice(0, -33) : base
  const short = hash && `${bare} ${hash.slice(0, 4)}-${hash.slice(-4)}`
  claim(base, id)
  if (short && entries.some((x) => x.isDirectory() && join(x.parentPath, x.name) === short)) claim(short, id)
  else if (hash) claim(bare, id)
}

/** Los nombres de columna que se han visto en las tablas de productos. */
const pick = (r, ...names) => names.map((n) => r[n]).find((v) => v !== undefined) ?? ''
const found = new Map()
for (const e of tables) {
  const all = parse(read(e)).map((r) => ({
    Name: pick(r, 'Name', 'Title', 'Titulo'),
    Qty: pick(r, 'Qty', 'Cantidad'),
    Price: 'Price' in r || 'Precio' in r ? pick(r, 'Price', 'Precio') : null,
    Link: pick(r, 'Link', 'URL', 'Link Drive'),
    zero: /^\$?0(\.0+)?$/.test(pick(r, 'Total')),
    named: 'Name' in r || 'Title' in r || 'Titulo' in r,
  }))
  if (!all.length || !all[0].named || all[0].Price === null || !pages.has(e.parentPath)) continue
  // Una fila sin precio que Notion totaliza en 0 no cobra nada: vacía se descarta y con nombre queda a 0.
  const rows = all
    .filter((r) => r.Name || r.Price || !r.zero)
    .map((r) => (r.Price === '' && r.zero ? { ...r, Price: '0' } : r))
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
