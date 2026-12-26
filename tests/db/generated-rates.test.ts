// Generado por cliente, quién debe, servicio principal y tasas automáticas (D-074 a D-077).
import { randomUUID } from 'node:crypto'
import { beforeAll, describe, expect, it } from 'vitest'
import { addMember, createTestDb, rpc, seedOrganization, select, SERVICE, type Actor, type TestDb } from './harness'

let db: TestDb
let ctx: Awaited<ReturnType<typeof seedOrganization>>
let team: Actor
let accountant: Actor
let today: string
const client: Record<string, string> = {}
const item = (unit_price: string, extra = {}) => ({ description: 'Pieza', quantity: '1', unit_price, ...extra })

async function draft(biz: string, to: string, issue: string, currency: string, items: object[], extra = {}) {
  return rpc(db, ctx.owner, 'save_invoice_draft', {
    p: { business_id: biz, client_id: client[to], currency, issue_date: issue, items, ...extra },
  })
}
async function issued(...args: Parameters<typeof draft>) {
  const d = await draft(...args)
  await rpc(db, ctx.owner, 'issue_invoice', {
    p: { invoice_id: d.id, version: d.version, idempotency_key: randomUUID() },
  })
  return d.id as string
}
const call = (fn: string, p: Record<string, unknown> = {}, actor: Actor = ctx.owner) =>
  rpc(db, actor, fn, { p: { organization_id: ctx.orgId, ...p } })
const march = { from: '2026-03-01', to: '2026-03-31' }
const service = { service_period_start: '2026-03-01', service_period_end: '2026-03-31' }

beforeAll(async () => {
  db = await createTestDb()
  ctx = await seedOrganization(db)
  team = (await addMember(db, ctx.owner, ctx.orgId, 'equipo@demo.test', 'team_member', [ctx.businessA])).actor
  accountant = (await addMember(db, ctx.owner, ctx.orgId, 'fin@demo.test', 'finance_manager', [ctx.businessA])).actor
  today = (await select(db, SERVICE, `select (now() at time zone 'America/Tegucigalpa')::date::text as d`))[0].d
  for (const name of ['Uno', 'Dos'])
    client[name] = (
      await call('save_client', { name, client_type: 'company', business_ids: [ctx.businessA, ctx.businessB] })
    ).id
  await call('set_exchange_rate', { base: 'USD', quote: 'HNL', rate: '25', effective_date: '2026-01-01' })
  await issued(ctx.businessA, 'Uno', '2026-04-02', 'USD', [item('300')], { ...service, due_date: '2026-04-10' })
  await issued(ctx.businessA, 'Uno', '2026-02-20', 'USD', [item('100')])
  await draft(ctx.businessA, 'Dos', '2026-03-05', 'HNL', [item('2500')], service)
  // Un borrador con dos períodos: solo cuenta en marzo la parte de marzo.
  await draft(ctx.businessB, 'Uno', '2026-03-06', 'USD', [
    item('40', service),
    item('60', { service_period_start: '2026-04-01', service_period_end: '2026-04-30' }),
  ])
})

describe('generado por cliente', () => {
  it('suma emitido y borradores del período de servicio, siempre por separado', async () => {
    const g = await call('get_generated', { ...march, compare_from: '2026-02-01', compare_to: '2026-02-28' })
    expect(g).toMatchObject({
      total: '440.00',
      issued: '300.00',
      drafts: '140.00',
      count: 3,
      draft_count: 2,
      missing: 0,
    })
    expect(g.previous).toBe('100.00')
    expect(g.clients).toEqual([
      {
        id: client.Uno,
        name: 'Uno',
        amount: '340.00',
        drafts: '40.00',
        via: null,
        previous: '100.00',
        count: 2,
        share: '77.3',
      },
      {
        id: client.Dos,
        name: 'Dos',
        amount: '100.00',
        drafts: '100.00',
        via: null,
        previous: null,
        count: 1,
        share: '22.7',
      },
    ])
    // Lo emitido es exactamente «Ingresos» por período de servicio.
    const { metrics } = await call('get_analytics', { ...march, sections: ['metrics'] })
    expect(metrics.servicio.income).toBe(g.issued)
  })

  it('respeta negocio y cliente, y avisa de lo que no tiene tasa', async () => {
    expect((await call('get_generated', { ...march, business_id: ctx.businessB })).total).toBe('40.00')
    expect((await call('get_generated', { ...march, client_id: client.Dos })).total).toBe('100.00')
    expect(await call('get_generated', { ...march, currency: 'EUR' })).toMatchObject({ total: '0.00', missing: 3 })
    expect(await call('get_generated', { from: '2020-01-01', to: '2020-01-31' })).toMatchObject({
      total: '0.00',
      count: 0,
      previous: null,
      clients: [],
    })
  })

  it('sin permiso de analítica no se ve, y solo cuentan los negocios propios', async () => {
    await expect(call('get_generated', march, team)).rejects.toThrow(/No tienes permiso/)
    await expect(call('get_debtors', {}, team)).rejects.toThrow(/No tienes permiso/)
    expect((await call('get_generated', march, accountant)).total).toBe('400.00')
  })
})

describe('quién debe', () => {
  it('agrupa los saldos por cliente y cuadra con el total por cobrar', async () => {
    const list = await call('get_debtors')
    expect(list).toHaveLength(2)
    expect(list[0]).toMatchObject({ name: 'Uno', amount: '500.00', missing: 0 })
    expect(list[0].invoices).toHaveLength(3)
    const { open } = await call('get_analytics', { sections: ['open'] })
    expect(open.receivable.amount).toBe('600.00')
  })

  it('lo que falta enviar también se debe, pero nunca está vencido (D-087)', async () => {
    const [dos] = await call('get_debtors', { client_id: client.Dos })
    expect(dos).toMatchObject({ amount: '100.00' })
    expect(dos.invoices).toEqual([
      expect.objectContaining({ number: null, due_date: null, currency: 'HNL', balance: '2500.00', days: 0 }),
    ])
    const { open } = await call('get_analytics', { sections: ['open'], client_id: client.Dos })
    expect(open.receivable).toMatchObject({ amount: '100.00', count: 1, overdue: '0.00', overdue_count: 0 })
    expect(open.receivable.buckets.find((b: { bucket: string }) => b.bucket === 'current').amount).toBe('100.00')
    // Antes de su fecha todavía no se debía.
    expect(await call('get_debtors', { client_id: client.Dos, to: '2026-03-01' })).toEqual([])
    // La lista de facturas da el mismo saldo, y el filtro de vencidas no la trae.
    const lists = (status: string) => call('list_invoices', { client_id: client.Dos, status })
    expect((await lists('pending')).items).toEqual([
      expect.objectContaining({ status: 'draft', overdue: false, balance: '2500.00' }),
    ])
    expect((await lists('overdue')).total).toBe(0)
  })
})

describe('servicio principal', () => {
  it('recoge las líneas sin servicio sin tocar la factura, y solo hay uno por negocio', async () => {
    const services = async () => (await call('get_analytics', { ...march, sections: ['services'] })).services
    expect((await services())[0].name).toBe('Sin servicio del catálogo')
    const save = (p: Record<string, unknown>) => call('save_service', p)
    const s = await save({
      business_id: ctx.businessA,
      name: 'Edición',
      unit: 'video',
      is_default: true,
      idempotency_key: randomUUID(),
    })
    expect(s.is_default).toBe(true)
    expect((await services())[0]).toMatchObject({ name: 'Edición', unit: 'video', amount: '300.00' })
    const lines = await select(db, SERVICE, 'select service_id, service_name from public.invoice_items')
    expect(lines.every((l) => l.service_id === null && l.service_name === null)).toBe(true)
    const other = await save({
      business_id: ctx.businessA,
      name: 'Otro',
      is_default: true,
      idempotency_key: randomUUID(),
    })
    const marked = await select(db, SERVICE, 'select id from public.services where is_default')
    expect(marked.map((x) => x.id)).toEqual([other.id])
    await expect(save({ id: other.id, active: false })).rejects.toThrow(/principal/)
    expect((await save({ id: other.id, is_default: false })).is_default).toBe(false)
  })
})

describe('tasas automáticas', () => {
  const sync = (days: object) => rpc(db, SERVICE, 'sync_exchange_rates', { p: { provider: 'prueba', days } })

  it('solo las ejecuta el servidor', async () => {
    await expect(rpc(db, ctx.owner, 'rate_sync_plan')).rejects.toThrow(/permission denied/)
    await expect(rpc(db, ctx.owner, 'sync_exchange_rates', { p: {} })).rejects.toThrow(/permission denied/)
  })

  it('pide hoy y las fechas con operaciones, guarda una vez y no pisa las manuales', async () => {
    const manual = await call('set_exchange_rate', { base: 'USD', quote: 'HNL', rate: '26.7', effective_date: today })
    const plan = await rpc(db, SERVICE, 'rate_sync_plan')
    expect(plan.currencies).toEqual(['EUR', 'HNL', 'MXN'])
    expect(plan.dates[0]).toBe(today)
    expect(plan.dates).toContain('2026-04-02')
    const r = { HNL: 26.8428869, EUR: 0.93, MXN: 19.8 }
    const days = Object.fromEntries(plan.dates.map((d: string) => [d, r]))
    const first = await sync(days)
    expect(first.saved).toBe(plan.dates.length * 3 - 1)
    expect(await sync(days)).toEqual({ saved: 0, odd: 0 })
    expect((await rpc(db, SERVICE, 'rate_sync_plan')).dates).toEqual([])
    const rows = await select(
      db,
      SERVICE,
      `select id, source from public.exchange_rates where effective_date = $1 and quote = 'HNL'`,
      [today],
    )
    expect(rows).toEqual([{ id: manual.id, source: 'manual' }])
    expect((await call('get_generated', { ...march, currency: 'EUR' })).missing).toBe(0)
  })

  it('no guarda una tasa disparatada ni fechas que nadie pidió', async () => {
    await db.exec(`alter table public.exchange_rates disable trigger user;
      delete from public.exchange_rates where quote = 'MXN' and effective_date = '${today}';
      insert into public.exchange_rates (organization_id, base, quote, rate, effective_date, source)
      select id, 'USD', 'MXN', 19.8, date '${today}' - 1, 'provider:prueba' from public.organizations;
      alter table public.exchange_rates enable trigger user;`)
    expect(await sync({ [today]: { MXN: 198 }, '2020-01-01': { MXN: 20 } })).toEqual({ saved: 0, odd: 1 })
    expect(await sync({ [today]: { MXN: 0 } })).toEqual({ saved: 0, odd: 0 })
    expect(await sync({ [today]: { MXN: 19.9 } })).toEqual({ saved: 1, odd: 0 })
  })
})
