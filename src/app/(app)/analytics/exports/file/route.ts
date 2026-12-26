import type { NextRequest } from 'next/server'
import { convertedLabel } from '@/lib/analytics'
import { toCsv } from '@/lib/csv'
import { EXPORT_COLUMNS, EXPORTS, exportValue, type ExportParam } from '@/lib/exports'
import { formatDateTime } from '@/lib/format'
import { can } from '@/lib/permissions'
import { toXlsx, type Cell, type Sheet } from '@/lib/xlsx'
import { getExport, getGenerated, getTrend } from '@/server/queries'
import { reportParams, type ReportParams } from '@/server/report-params'

const BASES = ['service', 'issue', 'cash'] as const

/** Un archivo (`que`) en CSV o Excel, o el libro completo (`que=todo`) con todas las hojas. */
export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams
  const p = await reportParams(Object.fromEntries(q), 'anio')
  if (!p) return denied()
  // Si falta el permiso en un negocio del alcance, no se entrega un archivo a medias.
  if (!(p.business ? [p.business] : p.readable).every((b) => can(b.permissions, 'analytics.export'))) return denied()

  const what = q.get('que')
  const excel = q.get('formato') !== 'csv'
  const chosen = what === 'todo' && excel ? EXPORTS : EXPORTS.filter((e) => e.key === what)
  if (chosen.length === 0) return new Response('La exportación pedida no existe', { status: 400 })

  const sheets: Sheet[] = []
  const capped: string[] = []
  for (const e of chosen) {
    // Sin permiso para una de las hojas, el libro sale sin ella; pedida sola, se rechaza abajo.
    const s = await build(e.key, p)
    if (!s) continue
    sheets.push(s.sheet)
    if (s.capped) capped.push(e.label)
  }
  if (sheets.length === 0) return denied()

  const { from, to } = p.period
  const about: Cell[][] = [
    ['Organización', p.org.name],
    ['Negocios', (p.business ? [p.business] : p.readable).map((b) => b.name).join(' + ')],
    ['Período', from && to ? `${from} a ${to}` : 'Todo el historial'],
    ['Moneda del reporte', p.currency],
    ['Conversión', convertedLabel(p.currency)],
    ['Generado el', `${formatDateTime(new Date().toISOString())} (hora de Honduras)`],
    ['Generado (indicador)', 'Por período de servicio, con lo que falta enviar también aparte'],
    ['Facturado', 'Facturas emitidas, por fecha de emisión'],
    ['Cobrado', 'Cobros confirmados, por fecha de pago'],
    ['Por cobrar', 'Saldo de las emitidas y total de las que faltan enviar, al día de hoy'],
    ...(capped.length ? [['Aviso', `Archivo cortado en 20 000 filas: ${capped.join(', ')}`]] : []),
  ]
  const name = `${what === 'todo' ? 'libro-contable' : what}-${from && to ? `${from}_${to}` : 'historial'}`
  const headers = (type: string, ext: string) => ({
    'content-type': type,
    'content-disposition': `attachment; filename="${name}.${ext}"`,
    'cache-control': 'private, no-store',
  })

  if (excel)
    return new Response(
      toXlsx([
        ...sheets,
        { name: 'Acerca de', columns: [{ label: 'Dato' }, { label: 'Valor', width: 70 }], rows: about },
      ]),
      { headers: headers('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'xlsx') },
    )
  // En CSV solo van el encabezado y las filas, para que cualquier programa lo lea sin limpiarlo.
  const [sheet] = sheets
  return new Response(
    toCsv([
      sheet!.columns.map((c) => c.label),
      ...sheet!.rows.map((r) => r.map((v) => (typeof v === 'boolean' ? (v ? 'Sí' : 'No') : v))),
    ]),
    { headers: headers('text/csv; charset=utf-8', 'csv') },
  )
}

async function build(key: ExportParam, p: ReportParams): Promise<{ sheet: Sheet; capped: boolean } | null> {
  const e = EXPORTS.find((x) => x.key === key)!
  if (key === 'mensual') return { sheet: await monthly(p, e.label), capped: false }
  if (key === 'clientes') return { sheet: await clients(p, e.label), capped: false }
  // Por cobrar es un saldo de hoy: no depende del período elegido.
  const open = key === 'por-cobrar'
  const r = await getExport({
    ...p.args,
    what: e.sql,
    ...(open && { status: 'pending', from: null, to: null }),
  })
  if (!r) return null
  const columns = EXPORT_COLUMNS[e.sql!]
  return {
    capped: r.capped,
    sheet: {
      name: e.label,
      columns: columns.map(([, label, type]) => ({ label: label.replace('{moneda}', r.currency), type })),
      rows: r.rows.map((row) => columns.map(([k]) => exportValue(k, row[k] ?? null))),
    },
  }
}

/** Los cuatro conceptos por mes, uno al lado del otro y sin mezclarse. */
async function monthly(p: ReportParams, name: string): Promise<Sheet> {
  const [service, issue, cash] = await Promise.all(BASES.map((basis) => getTrend({ ...p.args, basis })))
  const [from, to] = [p.period.from?.slice(0, 7), p.period.to?.slice(0, 7)]
  const at = (list: typeof service, month: string) => list!.find((x) => x.month === month)
  const money = 'money' as const
  return {
    name,
    columns: [
      { label: 'Mes', width: 11 },
      { label: 'Generado', type: money },
      { label: 'De ello sin enviar', type: money, width: 19 },
      { label: 'Facturado', type: money },
      { label: 'Cobrado', type: money },
      { label: 'Gastos devengados', type: money, width: 18 },
      { label: 'Beneficio estimado', type: money, width: 18 },
      { label: 'Gastos pagados', type: money, width: 16 },
      { label: 'Flujo neto', type: money },
      { label: 'Moneda', width: 9 },
      { label: 'Operaciones sin tasa', type: 'number', width: 20 },
    ],
    rows: service!
      .filter((s) => (!from || s.month >= from) && (!to || s.month <= to))
      .map((s) => {
        const i = at(issue!, s.month)
        const c = at(cash!, s.month)
        return [
          s.month,
          s.income,
          s.drafts,
          i?.income,
          c?.income,
          s.expense,
          s.net,
          c?.expense,
          c?.net,
          p.currency,
          Math.max(s.missing, i?.missing ?? 0, c?.missing ?? 0),
        ]
      }),
  }
}

async function clients(p: ReportParams, name: string): Promise<Sheet> {
  const [service, issue, cash] = await Promise.all(BASES.map((basis) => getGenerated({ ...p.args, basis })))
  const names = new Map([service!, issue!, cash!].flatMap((g) => g.clients.map((c) => [c.id, c.name] as const)))
  const of = (g: typeof service, id: string) => g!.clients.find((c) => c.id === id)
  const money = 'money' as const
  return {
    name,
    columns: [
      { label: 'Cliente', width: 32 },
      { label: 'Generado', type: money },
      { label: 'De ello sin enviar', type: money, width: 19 },
      { label: '% de lo generado', type: 'number', width: 17 },
      { label: 'Facturado', type: money },
      { label: 'Cobrado', type: money },
      { label: 'Moneda', width: 9 },
      { label: 'ID', width: 38 },
    ],
    rows: [...names]
      .map(([id, client]) => ({ id, client, s: of(service, id), i: of(issue, id), c: of(cash, id) }))
      .sort((a, b) => Number(b.s?.amount ?? 0) - Number(a.s?.amount ?? 0) || a.client.localeCompare(b.client, 'es'))
      .map(({ id, client, s, i, c }) => [
        client,
        s?.amount ?? '0',
        s?.drafts ?? '0',
        s?.share,
        i?.amount ?? '0',
        c?.amount ?? '0',
        p.currency,
        id,
      ]),
  }
}

const denied = () => new Response('No tienes permiso para exportar estos datos', { status: 403 })
