import { toCsv } from './csv'

export type ImportKind = 'client' | 'invoice' | 'line' | 'payment' | 'expense'
export type DateOrder = 'dmy' | 'mdy'
type FieldType = 'text' | 'amount' | 'date' | 'month' | 'currency' | 'type' | 'status'
type Field = { key: string; label: string; type?: FieldType; required?: boolean; alias?: string[]; example?: string }

/** Campos de cada tipo de archivo. El primer encabezado reconocido (etiqueta, clave o alias) asigna la columna. */
export const IMPORT_FIELDS: Record<ImportKind, Field[]> = {
  client: [
    { key: 'external_id', label: 'ID', alias: ['id externo', 'legacy_id'], example: 'C-1' },
    { key: 'name', label: 'Nombre', required: true, alias: ['name', 'cliente', 'client'], example: 'Agencia Ejemplo' },
    { key: 'client_type', label: 'Tipo', type: 'type', alias: ['type'], example: 'agencia' },
    { key: 'email', label: 'Correo', alias: ['email', 'e-mail'], example: 'hola@ejemplo.com' },
    { key: 'phone', label: 'Teléfono', alias: ['phone'] },
    { key: 'country', label: 'País', alias: ['country'], example: 'HN' },
    { key: 'address', label: 'Dirección', alias: ['address'] },
    { key: 'tax_id', label: 'Identificación fiscal', alias: ['rtn', 'nit'] },
    { key: 'notes', label: 'Notas', alias: ['notes'] },
    { key: 'status', label: 'Estado', type: 'status', alias: ['status'], example: 'activo' },
  ],
  invoice: [
    { key: 'external_id', label: 'ID', alias: ['id externo'], example: 'INV-001' },
    { key: 'number', label: 'Número', alias: ['number', 'numero de factura', 'no.'], example: 'INV-001' },
    { key: 'original_name', label: 'Nombre en el origen', alias: ['name', 'legacy_name'], example: 'Factura #001' },
    { key: 'client', label: 'Cliente', required: true, alias: ['client'], example: 'Agencia Ejemplo' },
    { key: 'status', label: 'Estado', type: 'status', required: true, alias: ['status'], example: 'emitida' },
    {
      key: 'issue_date',
      label: 'Fecha de emisión',
      type: 'date',
      alias: ['emision', 'apertura'],
      example: '2026-05-02',
    },
    { key: 'due_date', label: 'Vencimiento', type: 'date', alias: ['due date', 'vence'], example: '2026-05-31' },
    { key: 'month', label: 'Mes de servicio', type: 'month', alias: ['period', 'month', 'mes'], example: '2026-04' },
    { key: 'period_start', label: 'Inicio del período', type: 'date' },
    { key: 'period_end', label: 'Fin del período', type: 'date' },
    { key: 'currency', label: 'Moneda', type: 'currency', alias: ['currency'], example: 'USD' },
    { key: 'invoice_discount', label: 'Descuento', type: 'amount', alias: ['discount'] },
    { key: 'total', label: 'Total', type: 'amount', example: '300.00' },
    { key: 'balance', label: 'Saldo', type: 'amount', alias: ['por pagar', 'balance'], example: '100.00' },
    { key: 'contract_number', label: 'Contrato' },
    { key: 'notes', label: 'Notas', alias: ['notes'] },
    { key: 'terms', label: 'Términos', alias: ['terms', 'condiciones'] },
    { key: 'internal_notes', label: 'Notas internas' },
  ],
  line: [
    { key: 'invoice', label: 'Factura', required: true, alias: ['invoice'], example: 'INV-001' },
    {
      key: 'description',
      label: 'Descripción',
      required: true,
      alias: ['name', 'concepto', 'title'],
      example: 'Reel 1',
    },
    { key: 'quantity', label: 'Cantidad', type: 'amount', alias: ['qty', 'quantity'], example: '3' },
    {
      key: 'unit_price',
      label: 'Precio',
      type: 'amount',
      required: true,
      alias: ['price', 'precio unitario'],
      example: '100.00',
    },
    { key: 'discount', label: 'Descuento', type: 'amount', alias: ['discount'] },
    { key: 'service', label: 'Servicio', alias: ['service'] },
    { key: 'end_client', label: 'Cliente final', example: 'Cliente Final Ejemplo' },
    {
      key: 'drive_url',
      label: 'Enlace de Drive',
      alias: ['link', 'enlace', 'drive', 'url'],
      example: 'https://drive.google.com/drive/folders/ejemplo',
    },
    { key: 'period_start', label: 'Inicio del período', type: 'date' },
    { key: 'period_end', label: 'Fin del período', type: 'date' },
    { key: 'notes', label: 'Notas', alias: ['notes'] },
  ],
  payment: [
    { key: 'external_id', label: 'ID', alias: ['id externo'], example: 'P-1' },
    { key: 'invoice', label: 'Factura', required: true, alias: ['invoice'], example: 'INV-001' },
    { key: 'amount', label: 'Importe', type: 'amount', required: true, alias: ['amount', 'monto'], example: '200.00' },
    { key: 'currency', label: 'Moneda', type: 'currency', alias: ['currency'], example: 'USD' },
    { key: 'date', label: 'Fecha', type: 'date', alias: ['date', 'paid_on', 'cierre'], example: '2026-05-20' },
    { key: 'method', label: 'Método', alias: ['method'], example: 'PayPal' },
    { key: 'reference', label: 'Referencia', alias: ['reference'] },
    { key: 'notes', label: 'Notas', alias: ['notes', 'note'] },
  ],
  expense: [
    { key: 'external_id', label: 'ID', alias: ['id externo'], example: 'G-1' },
    {
      key: 'description',
      label: 'Descripción',
      required: true,
      alias: ['description', 'notes'],
      example: 'Suscripción',
    },
    {
      key: 'category',
      label: 'Categoría',
      required: true,
      alias: ['category'],
      example: 'Software y suscripciones',
    },
    { key: 'amount', label: 'Importe', type: 'amount', required: true, alias: ['amount', 'monto'], example: '12.00' },
    { key: 'currency', label: 'Moneda', type: 'currency', required: true, alias: ['currency'], example: 'USD' },
    { key: 'date', label: 'Fecha', type: 'date', required: true, alias: ['date'], example: '2026-05-03' },
    { key: 'due_date', label: 'Vencimiento', type: 'date' },
    { key: 'paid_date', label: 'Fecha de pago', type: 'date', alias: ['pagado'], example: '2026-05-03' },
    { key: 'client', label: 'Cliente', alias: ['client'] },
    { key: 'reference', label: 'Referencia', alias: ['reference'] },
    { key: 'notes', label: 'Notas' },
  ],
}

export const IMPORT_KINDS = Object.keys(IMPORT_FIELDS) as ImportKind[]
export const KIND_NAME: Record<ImportKind, string> = {
  client: 'Clientes',
  invoice: 'Facturas',
  line: 'Líneas de factura',
  payment: 'Cobros',
  expense: 'Gastos',
}
export const KIND_FILE: Record<ImportKind, string> = {
  client: 'clientes',
  invoice: 'facturas',
  line: 'lineas',
  payment: 'cobros',
  expense: 'gastos',
}
export const SOURCE_NAME = { v1: 'Sistema anterior (v1)', notion: 'Notion', csv: 'Otro archivo CSV' } as const
export type ImportSource = keyof typeof SOURCE_NAME

/** Lee un CSV completo: comillas dobles, saltos dentro de celdas, BOM y separador coma o punto y coma. */
export function parseCsv(input: string): { headers: string[]; rows: { n: number; cells: string[] }[] } {
  const text = input.replace(/^\uFEFF/, '')
  const firstLine = text.slice(0, text.search(/\r?\n|$/)).replace(/"[^"]*"/g, '')
  const sep = (firstLine.match(/;/g)?.length ?? 0) > (firstLine.match(/,/g)?.length ?? 0) ? ';' : ','
  const records: string[][] = []
  let cells: string[] = []
  let cell = ''
  let quoted = false
  const endCell = () => {
    cells.push(cell)
    cell = ''
  }
  const endRecord = () => {
    endCell()
    if (cells.some((c) => c.trim())) records.push(cells)
    else if (records.length) records.push([])
    cells = []
  }
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!
    if (quoted) {
      if (c !== '"') cell += c
      else if (text[i + 1] === '"') {
        cell += '"'
        i++
      } else quoted = false
    } else if (c === '"' && cell === '') quoted = true
    else if (c === sep) endCell()
    else if (c === '\n') endRecord()
    else if (c !== '\r' || text[i + 1] !== '\n') cell += c
  }
  if (quoted) throw new Error('El archivo tiene unas comillas sin cerrar')
  if (cell || cells.length) endRecord()
  const [headers = [], ...rest] = records
  // n es la fila tal como la enseña una hoja de cálculo (el encabezado es la 1).
  return {
    headers: headers.map((h) => h.trim()),
    rows: rest.map((r, i) => ({ n: i + 2, cells: r })).filter((r) => r.cells.length > 0),
  }
}

const plain = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[_\s]+/g, ' ')
    .trim()

export type Mapping = Record<string, number>

/** Asigna columnas por nombre. Cada columna se usa una vez. */
export function autoMap(kind: ImportKind, headers: string[]): Mapping {
  const names = headers.map(plain)
  const used = new Set<number>()
  const map: Mapping = {}
  const take = (f: Field, options: string[]) => {
    const i = names.findIndex((h, at) => !used.has(at) && options.includes(h))
    if (i >= 0) {
      map[f.key] = i
      used.add(i)
    }
  }
  for (const f of IMPORT_FIELDS[kind]) take(f, [plain(f.label), plain(f.key)])
  for (const f of IMPORT_FIELDS[kind]) if (!(f.key in map)) take(f, (f.alias ?? []).map(plain))
  return map
}

export const missingColumns = (kind: ImportKind, map: Mapping) =>
  IMPORT_FIELDS[kind].filter((f) => f.required && map[f.key] === undefined).map((f) => f.label)

/** Adivina de qué trata un archivo por su nombre y, si no, por las columnas que reconoce. */
export function guessKind(fileName: string, headers: string[]): ImportKind {
  const name = plain(fileName)
  const byName = IMPORT_KINDS.find((k) => name.includes(KIND_FILE[k]))
  if (byName) return byName
  const score = (k: ImportKind) =>
    Object.keys(autoMap(k, headers)).length - 10 * missingColumns(k, autoMap(k, headers)).length
  return IMPORT_KINDS.reduce((best, k) => (score(k) > score(best) ? k : best), 'client')
}

/** «$1,512.00» → «1512.00», «1.512,50» → «1512.50». Lo que no se entiende se deja igual y la importación lo rechaza. */
export function parseAmount(value: string) {
  const v = value
    .replace(/^(US|MX)?\$|^(USD|HNL|EUR|MXN|L\.?|€)\s*|\s*(USD|HNL|EUR|MXN|€)$/gi, '')
    .replace(/[\s\u00a0]/g, '')
  if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(v)) return v.replace(/,/g, '')
  if (/^\d{1,3}(\.\d{3})+,\d+$/.test(v)) return v.replace(/\./g, '').replace(',', '.')
  if (/^\d+,\d{1,2}$/.test(v)) return v.replace(',', '.')
  return v
}

const MONTHS: Record<string, number> = {}
'ene jan|feb|mar|abr apr|may|jun|jul|ago aug|sep set|oct|nov|dic dec'
  .split('|')
  .forEach((group, i) => group.split(' ').forEach((m) => (MONTHS[m] = i + 1)))
const monthOf = (word: string) => MONTHS[plain(word).slice(0, 3)]
const two = (n: number | string) => String(n).padStart(2, '0')

/** Fechas ISO, 02/05/2026, 2026/05/02 y «May 2, 2026». Una fecha sin año no se completa: se deja y se rechaza. */
export function parseDate(value: string, order: DateOrder = 'dmy') {
  const v = value.trim()
  let m = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[T\s].*)?$/.exec(v)
  if (m) return `${m[1]}-${two(m[2]!)}-${two(m[3]!)}`
  m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/.exec(v)
  if (m) return order === 'dmy' ? `${m[3]}-${two(m[2]!)}-${two(m[1]!)}` : `${m[3]}-${two(m[1]!)}-${two(m[2]!)}`
  m = /^([a-zé]+)\.? (\d{1,2}),? (\d{4})\b/i.exec(v)
  if (m && monthOf(m[1]!)) return `${m[3]}-${two(monthOf(m[1]!)!)}-${two(m[2]!)}`
  m = /^(\d{1,2}) (?:de )?([a-zé]+)\.? (?:de )?(\d{4})\b/i.exec(v)
  if (m && monthOf(m[2]!)) return `${m[3]}-${two(monthOf(m[2]!)!)}-${two(m[1]!)}`
  return v
}

/** «2026-04», «2026 Abr» o una fecha del mes → primer y último día. */
export function parseMonth(value: string): { start: string; end: string } | null {
  const v = value.replace(/ \(https?:.*$/, '').trim()
  let m = /^(\d{4})-(\d{2})(?:-\d{2})?/.exec(v)
  let year = m ? Number(m[1]) : 0
  let month = m ? Number(m[2]) : 0
  if (!m) {
    m = /^(\d{4}) ([a-zé]+)/i.exec(v)
    year = m ? Number(m[1]) : 0
    month = m ? (monthOf(m[2]!) ?? 0) : 0
  }
  if (month < 1 || month > 12) return null
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate()
  return { start: `${year}-${two(month)}-01`, end: `${year}-${two(month)}-${last}` }
}

const STATUS: Record<string, string> = {
  borrador: 'draft',
  draft: 'draft',
  emitida: 'issued',
  enviada: 'issued',
  pagada: 'issued',
  issued: 'issued',
  sent: 'issued',
  paid: 'issued',
  anulada: 'void',
  void: 'void',
  activo: 'active',
  active: 'active',
  archivado: 'archived',
  inactivo: 'archived',
  archived: 'archived',
}
const TYPE: Record<string, string> = {
  agencia: 'agency',
  agency: 'agency',
  empresa: 'company',
  company: 'company',
  persona: 'person',
  person: 'person',
}

export type ImportRow = { n: number; raw: Record<string, string> } & Record<string, unknown>

/**
 * Filas listas para la base: campos asignados y normalizados, más la fila original sin tocar.
 * Notion exporta una relación como «Agencia Norte (https://…)»: en el cliente se quita la dirección.
 */
export function toImportRows(
  kind: ImportKind,
  file: ReturnType<typeof parseCsv>,
  map: Mapping,
  order: DateOrder = 'dmy',
): ImportRow[] {
  return file.rows.map(({ n, cells }) => {
    const row: ImportRow = {
      n,
      raw: Object.fromEntries(file.headers.map((h, i) => [h || `Columna ${i + 1}`, cells[i] ?? ''])),
    }
    for (const f of IMPORT_FIELDS[kind]) {
      const at = map[f.key]
      const value = at === undefined ? '' : (cells[at] ?? '').trim()
      if (!value) continue
      if (f.type === 'amount') row[f.key] = parseAmount(value)
      else if (f.type === 'date') row[f.key] = parseDate(value, order)
      else if (f.type === 'currency') row[f.key] = value.toUpperCase()
      else if (f.type === 'status') row[f.key] = STATUS[plain(value)] ?? value
      else if (f.type === 'type') row[f.key] = TYPE[plain(value)] ?? value
      else if (f.type === 'month') {
        const m = parseMonth(value)
        // Un período escrito manda sobre el mes; un mes ilegible se rechaza en vez de ignorarse.
        row.period_start ??= m?.start ?? value
        row.period_end ??= m?.end ?? value
      } else row[f.key] = f.key === 'client' ? value.replace(/ \(https?:[^)]*\)/g, '').trim() : value
    }
    return row
  })
}

/** Plantilla con los encabezados y una fila de ejemplo. */
export const templateCsv = (kind: ImportKind) =>
  toCsv([IMPORT_FIELDS[kind].map((f) => f.label), IMPORT_FIELDS[kind].map((f) => f.example ?? '')])

/** Límite por envío, igual que en run_import: Supabase corta a los 8 s y cada fila tarda unos 5 ms (medido). */
export const MAX_IMPORT_ROWS = 1000

type CsvReport = {
  reconciliation: {
    totals: (Compared & { status: string })[]
    clients: (Compared & { client: string })[]
    months: (Compared & { month: string })[]
    expenses: Omit<Compared, 'balance' | 'system_balance'>[]
    differences: (Compared & { number: string | null; client: string })[]
  }
  issues: { kind: ImportKind; row: number; ref: string | null; outcome: string; message: string | null }[]
}
type Compared = { currency: string; total: string; system_total: string; balance: string; system_balance: string }
const OUTCOME_NAME: Record<string, string> = {
  imported: 'Entró, con aviso',
  skipped: 'Ya estaba',
  failed: 'No entró',
  reverted: 'Deshecha',
}

/** Informe para archivar o revisar en una hoja de cálculo: comparación con el origen y filas con aviso. */
export function importReportCsv({ reconciliation: r, issues }: CsvReport) {
  const compare = (
    group: string,
    name: string,
    x: Omit<Compared, 'balance' | 'system_balance'> & Partial<Compared>,
  ) => [group, name, x.currency, x.total, x.system_total, x.balance ?? '', x.system_balance ?? '']
  return toCsv([
    [
      'Comparación',
      'Nombre',
      'Moneda',
      'Total en el origen',
      'Total en el sistema',
      'Saldo en el origen',
      'Saldo en el sistema',
    ],
    ...r.totals.map((x) => compare('Totales', x.status === 'issued' ? 'Emitidas' : 'Borradores', x)),
    ...r.expenses.map((x) => compare('Totales', 'Gastos', x)),
    ...r.differences.map((x) => compare('Facturas con diferencias', `${x.number ?? 'Sin número'} · ${x.client}`, x)),
    ...r.clients.map((x) => compare('Por cliente', x.client, x)),
    ...r.months.map((x) => compare('Por mes', x.month, x)),
    [],
    ['Resultado', 'Archivo', 'Fila', 'Referencia', 'Motivo'],
    ...issues.map((x) => [OUTCOME_NAME[x.outcome] ?? x.outcome, KIND_NAME[x.kind], x.row, x.ref, x.message]),
  ])
}
