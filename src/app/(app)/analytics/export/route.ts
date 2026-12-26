import type { NextRequest } from 'next/server'
import { BASIS, convertedLabel, isRowKind, KIND_LABEL } from '@/lib/analytics'
import { toCsv } from '@/lib/csv'
import { can } from '@/lib/permissions'
import { getAnalytics, getReportRows } from '@/server/queries'
import { isUuid, reportParams, type ReportParams } from '@/server/report-params'

type Cells = (string | number | null | undefined)[][]

/** CSV del detalle (`tipo`) o del resumen (`informe=resumen`), con los mismos filtros que la pantalla. */
export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams
  const p = await reportParams(Object.fromEntries(q), 'anio')
  if (!p) return denied()
  // Todo lo que se exporta exige analytics.export; si falta en un negocio del alcance, no se entrega un archivo a medias.
  const scope = p.business ? [p.business] : p.readable
  if (!scope.every((b) => can(b.permissions, 'analytics.export'))) return denied()

  if (q.get('informe') === 'resumen') return csv('resumen', p, await summary(p))
  const kind = q.get('tipo')
  if (!isRowKind(kind)) return new Response('El reporte pedido no existe', { status: 400 })
  const category = q.get('categoria')
  const r = await getReportRows({
    ...p.args,
    kind,
    category_id: isUuid(category) ? category : null,
    export: true,
  })
  if (!r) return denied()
  const balance = kind === 'receivable' || kind === 'payable'
  return csv(kind, p, [
    ['Reporte', KIND_LABEL[kind]],
    ...(balance ? [['Saldos al', r.at]] : []),
    ...(r.total > r.rows.length ? [['Aviso', `El archivo trae ${r.rows.length} de ${r.total} operaciones`]] : []),
    ...(r.missing ? [['Aviso', `${r.missing} operaciones sin tasa a ${r.currency}, fuera del total`]] : []),
    [`Total en ${r.currency}`, r.converted],
    [],
    [
      'Fecha',
      'Vencimiento',
      'Negocio',
      'Referencia',
      'Cliente',
      'Categoría',
      'Moneda',
      balance ? 'Saldo' : 'Importe',
      `Importe en ${r.currency}`,
      'Tasa',
      'Fecha de la tasa',
      'Sin período de servicio',
    ],
    ...r.rows.map((o) => [
      o.date,
      o.due_date,
      o.business,
      o.ref,
      o.client,
      o.category,
      o.currency,
      o.amount,
      o.converted ?? 'Sin tasa',
      o.rate,
      o.rate_date,
      o.no_period ? 'Sí' : '',
    ]),
  ])
}

async function summary(p: ReportParams): Promise<Cells> {
  const a = await getAnalytics(p.args, ['metrics', 'series', 'categories', 'businesses', 'clients', 'services'])
  const t = BASIS[p.basis]
  const m = a.metrics[p.basis]
  return [
    ['Reporte', 'Rendimiento'],
    ['Base', t.by],
    ...(m.missing ? [['Aviso', `${m.missing} operaciones sin tasa a ${p.currency}, fuera de los totales`]] : []),
    [],
    [t.income, m.income],
    [t.expense, m.expense],
    [t.result, m.result],
    ['Margen %', m.margin],
    [],
    ['Mes', t.income, t.expense, t.result],
    ...a.series.map((s) => [s.month, s.income, s.expense, s.net]),
    [],
    ['Negocio', t.income, t.expense, t.result, 'Margen %'],
    ...a.businesses.map((b) => [b.name, b.income, b.expense, b.result, b.margin]),
    [],
    ['Cliente', 'Tipo', t.income, '% del total', 'Gastos asignados', 'Resultado estimado', 'Saldo por cobrar'],
    ...a.clients.map((c) => [
      c.name,
      c.client_type === 'agency' ? 'Agencia' : 'Cliente',
      c.income,
      c.share,
      c.direct_expense,
      c.result,
      c.balance,
    ]),
    [],
    ['Categoría', 'Tipo de costo', t.expense, '% del total'],
    ...a.categories.map((c) => [c.name, c.cost_type === 'direct' ? 'Directo' : 'General', c.amount, c.share]),
    ...(a.services
      ? [
          [],
          ['Servicio', 'Unidad', 'Cantidad', 'Importe', '% del total'],
          ...a.services.map((s) => [s.name, s.unit, s.quantity, s.amount, s.share]),
        ]
      : []),
  ]
}

function csv(name: string, p: ReportParams, rows: Cells) {
  const { from, to } = p.period
  const head: Cells = [
    ['Organización', p.org.name],
    ['Negocios', (p.business ? [p.business] : p.readable).map((b) => b.name).join(' + ')],
    ['Período', from && to ? `${from} a ${to}` : 'Todo el historial'],
    ['Moneda', p.currency],
    ['Conversión', convertedLabel(p.currency)],
    ...(p.clientId ? [['Filtro', 'Un solo cliente']] : []),
  ]
  const file = `${name}-${from && to ? `${from}_${to}` : 'historial'}-${p.currency}.csv`
  return new Response(toCsv([...head, ...rows]), {
    headers: {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': `attachment; filename="${file}"`,
      'cache-control': 'private, no-store',
    },
  })
}

const denied = () => new Response('No tienes permiso para exportar este reporte', { status: 403 })
