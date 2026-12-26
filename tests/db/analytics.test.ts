// Fase 7: A05, A13, X16 y X17 (permiso y filtros). Las bases de reporte no se mezclan y el detalle suma lo que la tarjeta.
import { randomUUID } from 'node:crypto'
import { beforeAll, describe, expect, it } from 'vitest'
import { addMember, createTestDb, rpc, seedOrganization, type Actor, type TestDb } from './harness'

let db: TestDb
let ctx: Awaited<ReturnType<typeof seedOrganization>>
let finance: Actor
let team: Actor
const client: Record<string, string> = {}
const cents = (v: string) => Math.round(Number(v) * 100)

async function invoice(
  biz: string,
  to: string,
  issue: string,
  currency: string,
  items: Record<string, unknown>[],
  extra = {},
) {
  const d = await rpc(db, ctx.owner, 'save_invoice_draft', {
    p: { business_id: biz, client_id: client[to], currency, issue_date: issue, items, ...extra },
  })
  await rpc(db, ctx.owner, 'issue_invoice', {
    p: { invoice_id: d.id, version: d.version, idempotency_key: randomUUID() },
  })
  return d.id as string
}
const item = (unit_price: string, extra = {}) => ({ description: 'Servicio', quantity: '1', unit_price, ...extra })
const pay = (biz: string, to: string, date: string, amount: string, currency: string, invoices: [string, string][]) =>
  rpc(db, ctx.owner, 'record_payment', {
    p: {
      business_id: biz,
      client_id: client[to],
      payment_date: date,
      amount,
      currency,
      idempotency_key: randomUUID(),
      allocations: invoices.map(([invoice_id, a]) => ({ invoice_id, amount: a })),
    },
  })
async function expense(biz: string, date: string, amount: string, currency: string, cost: string, extra = {}) {
  const { categories } = await rpc(db, ctx.owner, 'get_expense_options', { p_business: biz })
  return rpc(db, ctx.owner, 'record_expense', {
    p: {
      business_id: biz,
      category_id: categories.find((c: any) => c.cost_type === cost).id,
      description: `Gasto ${date}`,
      amount,
      currency,
      expense_date: date,
      idempotency_key: randomUUID(),
      ...extra,
    },
  })
}
const analytics = (p: Record<string, unknown> = {}, actor: Actor = ctx.owner) =>
  rpc(db, actor, 'get_analytics', {
    p: { organization_id: ctx.orgId, from: '2026-01-01', to: '2026-12-31', sections: ['metrics'], ...p },
  })
const rows = (kind: string, p: Record<string, unknown> = {}, actor: Actor = ctx.owner) =>
  rpc(db, actor, 'get_report_rows', {
    p: { organization_id: ctx.orgId, from: '2026-01-01', to: '2026-12-31', kind, ...p },
  })

beforeAll(async () => {
  db = await createTestDb()
  ctx = await seedOrganization(db)
  finance = (await addMember(db, ctx.owner, ctx.orgId, 'fin@demo.test', 'finance_manager', [ctx.businessA])).actor
  team = (await addMember(db, ctx.owner, ctx.orgId, 'equipo@demo.test', 'team_member', [ctx.businessA])).actor
  for (const name of ['Uno', 'Dos'])
    client[name] = (
      await rpc(db, ctx.owner, 'save_client', {
        p: {
          organization_id: ctx.orgId,
          name,
          client_type: name === 'Dos' ? 'agency' : 'company',
          business_ids: [ctx.businessA, ctx.businessB],
        },
      })
    ).id
  await rpc(db, ctx.owner, 'set_exchange_rate', {
    p: { organization_id: ctx.orgId, base: 'USD', quote: 'HNL', rate: '25', effective_date: '2026-01-01' },
  })
  // A05: trabajo de enero, facturado el 31 de enero, cobrado en marzo.
  const jan = await invoice(ctx.businessA, 'Uno', '2026-01-31', 'USD', [item('300')], {
    service_period_start: '2026-01-01',
    service_period_end: '2026-01-31',
    due_date: '2026-02-10',
  })
  await pay(ctx.businessA, 'Uno', '2026-03-05', '300', 'USD', [[jan, '300']])
  // Dos períodos en una factura en HNL emitida en marzo, con cobro parcial en abril.
  const multi = await invoice(ctx.businessA, 'Dos', '2026-03-02', 'HNL', [
    item('1000', { service_period_start: '2026-01-01', service_period_end: '2026-01-31' }),
    item('2000', { service_period_start: '2026-02-01', service_period_end: '2026-02-28' }),
  ])
  await pay(ctx.businessA, 'Dos', '2026-04-10', '1250', 'HNL', [[multi, '1250']])
  await invoice(ctx.businessB, 'Uno', '2026-02-15', 'USD', [item('500')], { due_date: '2026-03-01' })
  await invoice(ctx.businessB, 'Uno', '2026-02-16', 'MXN', [item('900')])
  await expense(ctx.businessA, '2026-01-20', '50', 'USD', 'direct', { client_id: client.Uno })
  await expense(ctx.businessA, '2026-02-10', '250', 'HNL', 'general', {
    disbursement: { amount: '250', payment_date: '2026-03-15' },
  })
  await expense(ctx.businessB, '2026-02-11', '40', 'USD', 'general')
})

describe('bases de reporte', () => {
  it('A05: enero en servicio y emisión, marzo en caja', async () => {
    const r = await analytics({
      business_id: ctx.businessA,
      client_id: client.Uno,
      sections: ['metrics', 'series'],
      basis: 'cash',
    })
    const cash = Object.fromEntries(r.series.map((s: any) => [s.month, s.income]))
    expect(cash['2026-01']).toBe('0.00')
    expect(cash['2026-03']).toBe('300.00')
    for (const basis of ['service', 'issue']) {
      const s = (await analytics({ business_id: ctx.businessA, client_id: client.Uno, sections: ['series'], basis }))
        .series
      expect(s.find((x: any) => x.month === '2026-01')).toMatchObject({
        income: '300.00',
        expense: '50.00',
        net: '250.00',
      })
      expect(s.find((x: any) => x.month === '2026-03').income).toBe('0.00')
    }
  })

  it('cada base tiene su resultado y su margen, y no comparten importes', async () => {
    const { metrics } = await analytics({ business_id: ctx.businessA, from: '2026-03-01', to: '2026-03-31' })
    expect(metrics.servicio).toMatchObject({ income: '0.00', expense: '0.00', result: '0.00', margin: null })
    expect(metrics.emision).toMatchObject({ income: '120.00', result: '120.00', margin: '100.0', income_count: 1 })
    expect(metrics.caja).toMatchObject({ income: '300.00', expense: '10.00', result: '290.00', margin: '96.7' })
    const jan = (await analytics({ business_id: ctx.businessA, from: '2026-01-01', to: '2026-01-31' })).metrics
    // 300 + 1000 HNL a 25 = 340; gasto directo 50.
    expect(jan.servicio).toMatchObject({ income: '340.00', expense: '50.00', result: '290.00', gross_margin: '85.3' })
  })

  it('compara con el período indicado y avisa de lo que no tiene tasa', async () => {
    const r = await analytics({
      from: '2026-02-01',
      to: '2026-02-28',
      compare_from: '2026-01-01',
      compare_to: '2026-01-31',
    })
    expect(r.metrics.emision).toMatchObject({ income: '500.00', missing: 1 })
    expect(r.metrics.no_period).toBe(2)
    expect(r.compare.emision.income).toBe('300.00')
  })

  it('un período negativo o sin límites se resuelve bien', async () => {
    await expect(analytics({ from: '2026-03-01', to: '2026-02-01' })).rejects.toThrow(/posterior/)
    const all = await analytics({ from: null, to: null, sections: ['series'] })
    expect(all.series).toHaveLength(12)
  })
})

describe('X16: cada cifra es la suma de su detalle', () => {
  const kinds: [string, string, 'income' | 'expense'][] = [
    ['service', 'servicio', 'income'],
    ['issue', 'emision', 'income'],
    ['cash_in', 'caja', 'income'],
    ['accrued', 'servicio', 'expense'],
    ['cash_out', 'caja', 'expense'],
  ]
  it('por negocio y en consolidado, en USD y en HNL', async () => {
    for (const currency of ['USD', 'HNL'])
      for (const [kind, view, side] of kinds) {
        const parts: number[] = []
        for (const business_id of [ctx.businessA, ctx.businessB, null]) {
          const { metrics } = await analytics({ business_id, currency })
          const detail = await rows(kind, { business_id, currency })
          const sum = detail.rows.reduce((n: number, r: any) => n + (r.converted ? cents(r.converted) : 0), 0)
          expect([kind, currency, business_id, sum]).toEqual([kind, currency, business_id, cents(metrics[view][side])])
          expect(detail.converted).toBe(metrics[view][side])
          parts.push(sum)
        }
        expect(parts[0]! + parts[1]!).toBe(parts[2])
      }
  })

  it('negocios, clientes, categorías, servicios y meses suman el total de la tarjeta', async () => {
    for (const [basis, view] of [
      ['service', 'servicio'],
      ['issue', 'emision'],
      ['cash', 'caja'],
    ] as const) {
      const r = await analytics({
        basis,
        sections: ['metrics', 'series', 'businesses', 'clients', 'categories', 'services'],
      })
      const total = (list: any[], key: string) => list.reduce((n, x) => n + cents(x[key]), 0)
      const income = cents(r.metrics[view].income)
      const spent = cents(r.metrics[view].expense)
      expect(total(r.businesses, 'income')).toBe(income)
      expect(total(r.businesses, 'expense')).toBe(spent)
      expect(total(r.clients, 'income')).toBe(income)
      expect(total(r.series, 'income')).toBe(income)
      expect(total(r.series, 'expense')).toBe(spent)
      expect(total(r.categories, 'amount')).toBe(spent)
      if (basis === 'cash') expect(r.services).toBeUndefined()
      else expect(total(r.services, 'amount')).toBe(income)
    }
  })
})

describe('saldos y cobranza', () => {
  it('por cobrar a una fecha: solo cuentan los pagos hechos hasta ese día', async () => {
    const at = async (to: string) =>
      (await analytics({ from: null, to, sections: ['open'], business_id: ctx.businessA })).open
    expect((await at('2026-02-20')).receivable).toMatchObject({
      amount: '300.00',
      count: 1,
      overdue: '300.00',
      overdue_count: 1,
    })
    expect((await at('2026-03-31')).receivable).toMatchObject({ amount: '120.00', count: 1 })
    const april = await at('2026-04-30')
    expect(april.receivable.amount).toBe('70.00')
    expect(april.payable).toMatchObject({ amount: '50.00', count: 1 })
    expect((await rows('receivable', { to: '2026-04-30', business_id: ctx.businessA })).converted).toBe('70.00')
  })

  it('antigüedad por tramos: suma el total y separa lo que no ha vencido', async () => {
    const { open } = await analytics({ to: '2026-03-01', sections: ['open'] })
    const b = Object.fromEntries(open.receivable.buckets.map((x: any) => [x.bucket, x.amount]))
    // 300 vencía el 10 feb (19 días); 500 vence el mismo 1 mar: todavía no está vencida.
    expect(b).toMatchObject({ current: '500.00', '0-30': '300.00', '31-60': '0.00' })
    const later = await analytics({ to: '2026-06-15', sections: ['open'] })
    const sum = later.open.receivable.buckets.reduce((n: number, x: any) => n + cents(x.amount), 0)
    expect(sum).toBe(cents(later.open.receivable.amount))
    expect(later.open.receivable.missing).toBe(1)
  })

  it('días de cobro: solo facturas saldadas, por el cobro que las saldó', async () => {
    const { collection } = await analytics({ sections: ['collection'] })
    expect(collection).toEqual({ count: 1, days: '33.0', weighted_days: '33.0' })
  })

  it('los últimos movimientos son de caja', async () => {
    const { recent } = await analytics({ sections: ['recent'], business_id: ctx.businessA })
    expect(recent.map((r: any) => [r.kind, r.date, r.amount])).toEqual([
      ['cash_in', '2026-04-10', '1250.00'],
      ['cash_out', '2026-03-15', '250.00'],
      ['cash_in', '2026-03-05', '300.00'],
    ])
  })
})

describe('permisos', () => {
  it('A13: Equipo no ve analítica ni su detalle', async () => {
    await expect(analytics({}, team)).rejects.toThrow(/permiso/)
    await expect(rows('issue', {}, team)).rejects.toThrow(/permiso/)
  })
  it('Finanzas solo ve los negocios asignados, también en consolidado', async () => {
    const r = await analytics({ sections: ['metrics', 'businesses'] }, finance)
    expect(r.businesses.map((b: any) => b.id)).toEqual([ctx.businessA])
    await expect(analytics({ business_id: ctx.businessB }, finance)).rejects.toThrow(/permiso/)
    expect((await rows('issue', {}, finance)).rows.every((x: any) => x.business === 'Negocio A')).toBe(true)
  })
  it('exportar exige su propio permiso', async () => {
    expect((await rows('issue', { export: true }, finance)).total).toBe(2)
    await db.query(
      `delete from public.role_permissions where role_key = 'finance_manager' and permission_key = 'analytics.export'`,
    )
    await expect(rows('issue', { export: true }, finance)).rejects.toThrow(/permiso/)
    expect((await rows('issue', {}, finance)).total).toBe(2)
  })
})
