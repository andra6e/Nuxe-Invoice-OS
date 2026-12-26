// Facturas por período y mes, ingresos por cliente en cada criterio, movimientos y exportaciones (D-080 a D-083).
import { randomUUID } from 'node:crypto'
import { beforeAll, describe, expect, it } from 'vitest'
import { addMember, createTestDb, rpc, seedOrganization, type Actor, type TestDb } from './harness'

let db: TestDb
let ctx: Awaited<ReturnType<typeof seedOrganization>>
let other: Awaited<ReturnType<typeof seedOrganization>>
let team: Actor
let accountant: Actor
const id: Record<string, string> = {}

const call = (fn: string, p: Record<string, unknown> = {}, actor: Actor = ctx.owner) =>
  rpc(db, actor, fn, { p: { organization_id: ctx.orgId, ...p } })
const line = (unit_price: string, extra = {}) => ({ description: 'Pieza', quantity: '1', unit_price, ...extra })

async function draft(client: string, items: object[], extra: object = {}) {
  return call('save_invoice_draft', {
    business_id: ctx.businessA,
    client_id: id[client],
    currency: 'USD',
    items,
    ...extra,
  })
}
async function issue(client: string, items: object[], extra: object = {}) {
  const d = await draft(client, items, extra)
  await call('issue_invoice', { invoice_id: d.id, version: d.version, idempotency_key: randomUUID() })
  return d.id as string
}
const pay = (client: string, date: string, amount: string, invoice: string, currency = 'USD', extra = {}) =>
  call('record_payment', {
    business_id: ctx.businessA,
    client_id: id[client],
    payment_date: date,
    amount,
    currency,
    idempotency_key: randomUUID(),
    allocations: [{ invoice_id: invoice, amount }],
    ...extra,
  })
const month = (m: string) => {
  const [y, n] = m.split('-').map(Number) as [number, number]
  return { from: `${m}-01`, to: new Date(Date.UTC(y, n, 0)).toISOString().slice(0, 10) }
}

beforeAll(async () => {
  db = await createTestDb()
  ctx = await seedOrganization(db)
  other = await seedOrganization(db, 'Otra', 'otra@demo.test')
  team = (await addMember(db, ctx.owner, ctx.orgId, 'equipo@demo.test', 'team_member', [ctx.businessA])).actor
  accountant = (await addMember(db, ctx.owner, ctx.orgId, 'fin@demo.test', 'finance_manager', [ctx.businessA])).actor
  const business_ids = [ctx.businessA, ctx.businessB]
  for (const [name, client_type] of [
    ['Agencia', 'agency'],
    ['Final', 'company'],
    ['Directo', 'company'],
  ] as const)
    id[name] = (await call('save_client', { name, client_type, business_ids })).id
  await call('set_agency_link', { agency_id: id.Agencia, end_client_id: id.Final, status: 'active' })
  // Trabajo de noviembre emitido en diciembre y cobrado, a medias, en enero de 2026.
  id.uno = await issue('Agencia', [line('100', { end_client_id: id.Final }), line('50')], {
    issue_date: '2025-12-04',
    due_date: '2025-12-20',
    service_period_start: '2025-11-01',
    service_period_end: '2025-11-30',
  })
  id.dos = await issue('Directo', [line('80')], {
    issue_date: '2025-11-10',
    due_date: '2025-11-20',
    service_period_start: '2025-11-01',
    service_period_end: '2025-11-30',
  })
  id.borrador = (
    await draft('Directo', [line('25')], {
      issue_date: '2025-12-09',
      service_period_start: '2025-12-01',
      service_period_end: '2025-12-31',
    })
  ).id
  await pay('Agencia', '2026-01-08', '60', id.uno!)
  id.pago = (await pay('Directo', '2025-11-25', '80', id.dos!)).id
})

describe('facturas por período', () => {
  const list = (p: object) => call('list_invoices', { group: true, page_size: 100, ...p })
  const ids = (r: { items: { id: string }[] }) => r.items.map((i) => i.id)

  it('cada criterio usa su propia fecha', async () => {
    expect(ids(await list({ date_field: 'issue', ...month('2025-12') }))).toEqual([id.borrador, id.uno])
    expect(ids(await list({ date_field: 'service', ...month('2025-11') })).sort()).toEqual([id.uno, id.dos].sort())
    expect(ids(await list({ date_field: 'service', ...month('2025-12') }))).toEqual([id.borrador])
    expect(ids(await list({ date_field: 'due', ...month('2025-11') }))).toEqual([id.dos])
    expect(ids(await list({ date_field: 'payment', ...month('2026-01') }))).toEqual([id.uno])
    expect(ids(await list({ date_field: 'payment', ...month('2026-02') }))).toEqual([])
  })

  it('resume cada mes: emitido, borradores, cobrado y saldo por separado', async () => {
    const r = await list({ from: '2025-01-01', to: '2025-12-31' })
    expect(r.months).toEqual([
      {
        month: '2025-12',
        count: 2,
        totals: [
          { currency: 'USD', issued: '150.00', drafts: '25.00', draft_count: 1, paid: '60.00', balance: '90.00' },
        ],
      },
      {
        month: '2025-11',
        count: 1,
        totals: [{ currency: 'USD', issued: '80.00', drafts: '0.00', draft_count: 0, paid: '80.00', balance: '0.00' }],
      },
    ])
    expect(r.totals).toEqual([
      {
        currency: 'USD',
        count: 3,
        issued: '230.00',
        drafts: '25.00',
        draft_count: 1,
        paid: '140.00',
        balance: '90.00',
      },
    ])
    expect(r.items.map((i: { month: string }) => i.month)).toEqual(['2025-12', '2025-12', '2025-11'])
    expect(ids(await list({ month: '2025-11' }))).toEqual([id.dos])
    expect(r.summary).toEqual([{ currency: 'USD', receivable: '90.00', overdue: expect.any(String) }])
  })

  it('ordena dentro del mes y rechaza criterios desconocidos', async () => {
    expect(ids(await call('list_invoices', { sort: 'total', dir: 'asc' }))).toEqual([id.borrador, id.dos, id.uno])
    expect(ids(await call('list_invoices', { sort: 'client', dir: 'asc' }))[0]).toBe(id.uno)
    await expect(list({ sort: 'x' })).rejects.toThrow(/orden/)
    await expect(list({ date_field: 'x' })).rejects.toThrow(/criterio de fecha/)
    await expect(list({ from: '2025-12-31', to: '2025-01-01' })).rejects.toThrow(/posterior/)
    await expect(list({}), 'sin permiso').resolves.toBeTruthy()
    await expect(call('list_invoices', {}, team)).rejects.toThrow(/No tienes permiso/)
  })

  it('los años salen de los registros propios', async () => {
    expect(await rpc(db, ctx.owner, 'list_years', { p_org: ctx.orgId })).toEqual({ min: 2025, max: 2026 })
    expect(await rpc(db, other.owner, 'list_years', { p_org: ctx.orgId })).toEqual({ min: null, max: null })
  })
})

describe('ingresos por cliente', () => {
  const gen = (p: Record<string, unknown>) => call('get_generated', p)

  it('el total de cada criterio es el de su indicador', async () => {
    for (const [basis, key, m] of [
      ['service', 'servicio', '2025-11'],
      ['issue', 'emision', '2025-12'],
      ['cash', 'caja', '2025-11'],
    ] as const) {
      const g = await gen({ basis, ...month(m) })
      const { metrics } = await call('get_analytics', { basis, sections: ['metrics'], ...month(m) })
      expect(g.issued).toBe(metrics[key].income)
      const sum = g.clients.reduce((n: number, c: { amount: string }) => n + Number(c.amount), 0)
      expect(sum.toFixed(2)).toBe(g.total)
    }
  })

  it('una agencia y su cliente final nunca cuentan dos veces', async () => {
    const payer = await gen({ basis: 'service', ...month('2025-11') })
    const end = await gen({ basis: 'service', by_end: true, ...month('2025-11') })
    expect(payer.total).toBe('230.00')
    expect(end.total).toBe('230.00')
    expect(end.count).toBe(2)
    const by = Object.fromEntries(end.clients.map((c: { name: string }) => [c.name, c]))
    expect(by.Final).toMatchObject({ amount: '100.00', via: 'Agencia' })
    expect(by.Agencia).toMatchObject({ amount: '50.00', via: null })
  })

  it('compara cada cliente con su período anterior', async () => {
    const g = await gen({ basis: 'service', ...month('2025-12'), compare_from: '2025-11-01', compare_to: '2025-11-30' })
    expect(g).toMatchObject({ total: '25.00', drafts: '25.00', previous: '230.00' })
    expect(g.clients[0]).toMatchObject({ name: 'Directo', previous: '80.00' })
    await expect(gen({ basis: 'x' })).rejects.toThrow(/base del reporte/)
  })
})

describe('evolución y beneficio estimado', () => {
  it('cada mes coincide con su indicador, borradores incluidos', async () => {
    const trend = await call('get_trend', { basis: 'service', ...month('2025-12') })
    expect(trend).toHaveLength(12)
    expect(trend.at(-1)).toMatchObject({ month: '2025-12', income: '25.00', drafts: '25.00', net: '25.00' })
    expect(trend.at(-2)).toMatchObject({ month: '2025-11', income: '230.00', drafts: '0.00' })
    const cash = await call('get_trend', { basis: 'cash', ...month('2026-01') })
    expect(cash.at(-1)).toMatchObject({ month: '2026-01', income: '60.00', prev_income: null })
    await expect(call('get_trend', {}, team)).rejects.toThrow(/No tienes permiso/)
  })

  it('beneficio = generado − gastos devengados', async () => {
    const g = await call('get_generated', { ...month('2025-11') })
    expect(g.estimate).toMatchObject({ expense: '0.00', result: '230.00', margin: '100.0', previous_result: null })
    expect((await call('get_generated', { basis: 'issue', ...month('2025-11') })).estimate).toBeUndefined()
  })
})

describe('movimientos', () => {
  it('separa entradas y salidas con su origen y no suma los anulados', async () => {
    const { categories } = await rpc(db, ctx.owner, 'get_expense_options', { p_business: ctx.businessA })
    await call('set_exchange_rate', { base: 'USD', quote: 'HNL', rate: '25', effective_date: '2025-11-01' })
    await call('record_expense', {
      business_id: ctx.businessA,
      category_id: categories[0].id,
      description: 'Licencia',
      amount: '500',
      currency: 'HNL',
      expense_date: '2025-11-12',
      idempotency_key: randomUUID(),
      disbursement: { amount: '500', payment_date: '2025-11-12' },
    })
    const r = await call('list_movements', { currency: 'USD', ...month('2025-11') })
    expect(r).toMatchObject({ total: 2, in: '80.00', out: '20.00', net: '60.00', missing: 0, undated: 0 })
    expect(r.items[0]).toMatchObject({ kind: 'in', client: 'Directo', amount: '80.00', status: 'confirmed' })
    expect(r.items[0].invoices).toEqual([expect.objectContaining({ id: id.dos, amount: '80.00' })])
    expect(r.items[1]).toMatchObject({
      kind: 'out',
      description: 'Licencia',
      currency: 'HNL',
      converted: '20.00',
      rate: '0.04',
    })
    expect((await call('list_movements', { kind: 'out' })).total).toBe(1)
    expect((await call('list_movements', { q: 'licen' })).total).toBe(1)
    const { metrics } = await call('get_analytics', {
      basis: 'cash',
      sections: ['metrics'],
      currency: 'USD',
      ...month('2025-11'),
    })
    expect(metrics.caja.income).toBe(r.in)
    expect(metrics.caja.expense).toBe(r.out)
  })

  it('respeta los permisos de cada negocio y organización', async () => {
    await expect(call('list_movements', {}, team)).rejects.toThrow(/No tienes permiso/)
    await expect(call('list_movements', {}, other.owner)).rejects.toThrow(/No tienes permiso/)
    expect((await call('list_movements', {}, accountant)).total).toBe(3)
  })
})

describe('exportaciones', () => {
  const get = (what: string, p: object = {}, actor?: Actor) =>
    call('get_export', { what, currency: 'USD', ...p }, actor)

  it('entregan ids, fechas, monedas, tasas y estados, y cuadran con las listas', async () => {
    const invoices = await get('invoices', { from: '2025-01-01', to: '2025-12-31' })
    expect(invoices.rows).toHaveLength(3)
    expect(invoices.rows.find((r: { id: string }) => r.id === id.uno)).toMatchObject({
      status: 'issued',
      total: '150.00',
      paid: '60.00',
      balance: '90.00',
      converted: '150.00',
      rate: null,
    })
    expect((await get('lines')).rows).toHaveLength(4)
    const payments = await get('payments')
    expect(payments.rows).toHaveLength(2)
    expect(payments.rows[0]).toMatchObject({ date: '2026-01-08', amount: '60.00', applied: '60.00', unapplied: '0.00' })
    expect((await get('allocations')).rows[0]).toMatchObject({ invoice_id: id.uno, amount_applied: '60.00' })
    expect((await get('expenses')).rows[0]).toMatchObject({
      currency: 'HNL',
      amount: '500.00',
      converted: '20.00',
      rate: '0.04',
    })
    const moves = await get('movements', month('2025-11'))
    expect(moves.rows.map((r: { kind: string }) => r.kind)).toEqual(['in', 'out'])
    expect(moves.capped).toBe(false)
  })

  it('exigen permiso y no cruzan organizaciones', async () => {
    await expect(get('invoices', {}, team)).rejects.toThrow(/No tienes permiso/)
    await expect(get('invoices', {}, other.owner)).rejects.toThrow(/No tienes permiso/)
    await expect(get('nada')).rejects.toThrow(/no existe/)
  })
})

describe('entregas por cliente', () => {
  it('salen para quien paga y para el cliente final, solo con enlace si se pide', async () => {
    const url = 'https://example.test/entrega'
    const invoice = await issue('Agencia', [line('10', { end_client_id: id.Final, drive_url: url }), line('5')], {
      issue_date: '2026-03-01',
      service_period_start: '2026-03-01',
      service_period_end: '2026-03-31',
    })
    const mine = async (client: string, extra = {}, actor?: Actor) =>
      (await call('list_deliverables', { client_id: id[client], page_size: 50, ...extra }, actor)).items.filter(
        (x: { invoice_id: string }) => x.invoice_id === invoice,
      )
    expect(await mine('Agencia')).toHaveLength(2)
    expect(await mine('Agencia', { with_link: true })).toHaveLength(1)
    expect((await mine('Final'))[0]).toMatchObject({ drive_url: url, client_name: 'Agencia' })
    expect(await mine('Directo')).toHaveLength(0)
    expect(JSON.stringify(await mine('Agencia', {}, team))).not.toMatch(/price|total|amount/)
    await expect(call('list_deliverables', { client_id: id.Agencia }, other.owner)).rejects.toThrow(/permiso/)
  })
})
