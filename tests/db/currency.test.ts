// Fase 6: A09, A10, X14, X15, pagos de gastos en otra moneda y diferencias de cambio.
import { randomUUID } from 'node:crypto'
import { beforeAll, describe, expect, it } from 'vitest'
import { addMember, createTestDb, rpc, seedOrganization, type Actor, type TestDb } from './harness'

let db: TestDb
let ctx: Awaited<ReturnType<typeof seedOrganization>>
let finance: Actor
let team: Actor
let client: string
let category: string

const rate = (base: string, quote: string, value: string, date: string, extra: Record<string, unknown> = {}) =>
  rpc(db, ctx.owner, 'set_exchange_rate', {
    p: { organization_id: ctx.orgId, base, quote, rate: value, effective_date: date, ...extra },
  })

async function invoice(total: string, currency: string, issue: string, extra: Record<string, unknown> = {}) {
  const d = await rpc(db, ctx.owner, 'save_invoice_draft', {
    p: {
      business_id: ctx.businessA,
      client_id: client,
      currency,
      issue_date: issue,
      items: [{ description: 'Servicio', quantity: '1', unit_price: total }],
      ...extra,
    },
  })
  await rpc(db, ctx.owner, 'issue_invoice', {
    p: { invoice_id: d.id, version: d.version, idempotency_key: randomUUID() },
  })
  return d.id as string
}

const expense = async (amount: string, currency: string, date: string, extra: Record<string, unknown> = {}) =>
  (
    await rpc(db, finance, 'record_expense', {
      p: {
        business_id: ctx.businessA,
        category_id: category,
        description: `Gasto ${amount} ${currency}`,
        amount,
        currency,
        expense_date: date,
        idempotency_key: randomUUID(),
        ...extra,
      },
    })
  ).id as string

const disburse = (id: string, p: Record<string, unknown>, actor: Actor = finance) =>
  rpc(db, actor, 'record_expense_disbursement', {
    p: { expense_id: id, payment_date: '2026-06-10', idempotency_key: randomUUID(), ...p },
  })

const report = (p: Record<string, unknown> = {}, actor: Actor = finance) =>
  rpc(db, actor, 'get_fx_report', { p: { organization_id: ctx.orgId, business_id: ctx.businessA, ...p } })

const rateOn = async (from: string, to: string, date: string) =>
  (
    await db.query<{ kind: string; rate: string; d: string }>(
      `select kind, trim_scale(round(num / den, 6))::text as rate, rate_date::text as d from private.rate_on($1, $2, $3, $4)`,
      [ctx.orgId, from, to, date],
    )
  ).rows[0]

beforeAll(async () => {
  db = await createTestDb()
  ctx = await seedOrganization(db)
  finance = (await addMember(db, ctx.owner, ctx.orgId, 'fin@demo.test', 'finance_manager', [ctx.businessA])).actor
  team = (await addMember(db, ctx.owner, ctx.orgId, 'equipo@demo.test', 'team_member', [ctx.businessA])).actor
  client = (
    await rpc(db, ctx.owner, 'save_client', {
      p: { organization_id: ctx.orgId, name: 'Cliente', client_type: 'company', business_ids: [ctx.businessA] },
    })
  ).id
  category = (await rpc(db, finance, 'get_expense_options', { p_business: ctx.businessA })).categories[0].id
  await rate('USD', 'HNL', '25', '2026-01-01')
  await rate('USD', 'HNL', '26', '2026-03-01')
  await rate('EUR', 'USD', '1.10', '2026-01-15')
})

describe('tasa aplicable a una fecha (FINANCIAL_RULES §7)', () => {
  it('usa la última con fecha ≤ la de la operación, y ninguna si todavía no había', async () => {
    expect(await rateOn('USD', 'HNL', '2026-02-28')).toEqual({ kind: 'direct', rate: '25', d: '2026-01-01' })
    expect(await rateOn('USD', 'HNL', '2026-03-01')).toEqual({ kind: 'direct', rate: '26', d: '2026-03-01' })
    expect(await rateOn('USD', 'HNL', '2025-12-31')).toBeUndefined()
    expect(await rateOn('MXN', 'USD', '2026-06-01')).toBeUndefined()
  })

  it('marca la inversa como derivada y el cruce por USD con la fecha de su tasa más antigua', async () => {
    expect(await rateOn('HNL', 'USD', '2026-02-01')).toEqual({ kind: 'derived', rate: '0.04', d: '2026-01-01' })
    expect(await rateOn('EUR', 'HNL', '2026-04-01')).toEqual({ kind: 'crossed', rate: '28.6', d: '2026-01-15' })
    expect(await rateOn('HNL', 'HNL', '2020-01-01')).toMatchObject({ kind: 'same', rate: '1' })
  })
})

describe('consolidación', () => {
  it('A09: una factura en USD en un reporte en HNL usa la tasa histórica de su emisión', async () => {
    await invoice('100', 'USD', '2026-02-10')
    const before = await report({ currency: 'HNL', from: '2026-02-01', to: '2026-02-28' })
    expect(before.consolidated.issue).toEqual({ converted: '2500.00', missing: 0 })
    expect(before.rates).toEqual([
      expect.objectContaining({
        currency: 'USD',
        kind: 'direct',
        rate: '25',
        rate_date: '2026-01-01',
        max_age_days: 40,
      }),
    ])
    // Una tasa nueva no reescribe el pasado.
    await rate('USD', 'HNL', '27', '2026-05-01')
    const after = await report({ currency: 'HNL', from: '2026-02-01', to: '2026-02-28' })
    expect(after.consolidated).toEqual(before.consolidated)
  })

  it('X14: lo que no tiene tasa queda fuera del total y se informa cuánto es', async () => {
    const id = await invoice('5000', 'MXN', '2026-02-15')
    const r = await report({ from: '2026-02-01', to: '2026-02-28' })
    expect(r.currency).toBe('USD')
    expect(r.consolidated.issue).toEqual({ converted: '100.00', missing: 1 })
    expect(r.totals.find((t: any) => t.kind === 'issue' && t.currency === 'MXN')).toMatchObject({
      count: 1,
      amount: '5000.00',
      converted: '0.00',
      missing_count: 1,
      missing_amount: '5000.00',
    })
    expect(r.missing).toEqual([
      expect.objectContaining({ kind: 'issue', source_id: id, currency: 'MXN', amount: '5000.00', date: '2026-02-15' }),
    ])
  })

  it('A10: informa la fecha y la antigüedad de la tasa usada, sin presentarla como actual', async () => {
    await invoice('2700', 'HNL', '2026-11-01')
    const r = await report({ from: '2026-11-01', to: '2026-11-30' })
    expect(r.rates[0]).toMatchObject({ kind: 'derived', rate_date: '2026-05-01', max_age_days: 184 })
    expect(r.consolidated.issue.converted).toBe('100.00')
  })

  it('reparte una factura de varios períodos sin perder céntimos, en su moneda y convertida', async () => {
    await invoice('0', 'HNL', '2026-08-05', {
      items: [
        {
          description: 'Junio',
          quantity: '1',
          unit_price: '333.33',
          service_period_start: '2026-06-01',
          service_period_end: '2026-06-30',
        },
        {
          description: 'Julio',
          quantity: '1',
          unit_price: '333.33',
          service_period_start: '2026-07-01',
          service_period_end: '2026-07-31',
        },
        {
          description: 'Cruza',
          quantity: '1',
          unit_price: '333.34',
          service_period_start: '2026-07-15',
          service_period_end: '2026-08-14',
        },
      ],
      invoice_discount: '0.01',
    })
    const whole = await report({ from: '2026-06-01', to: '2026-08-31' })
    const service = whole.totals.find((t: any) => t.kind === 'service')
    const issue = whole.totals.find((t: any) => t.kind === 'issue')
    expect(service).toMatchObject({ amount: '999.99', count: 3 })
    expect(service.converted).toBe(issue.converted)
    expect(issue).toMatchObject({ amount: '999.99', count: 1, converted: '37.04' })
    // El período que cruza de mes cuenta entero en el mes en que termina.
    const july = await report({ from: '2026-07-01', to: '2026-07-31' })
    expect(july.totals).toHaveLength(1)
    expect(july.totals[0]).toMatchObject({ kind: 'service', count: 1, amount: '333.32' })
  })
})

describe('X15: corregir una tasa', () => {
  it('inserta otra, la asignación conserva la original y el aviso dice qué cambia en los reportes', async () => {
    const used = await rate('USD', 'HNL', '26.4', '2026-09-01')
    const inv = await invoice('100', 'USD', '2026-09-02')
    const pay = await rpc(db, finance, 'record_payment', {
      p: {
        business_id: ctx.businessA,
        client_id: client,
        payment_date: '2026-09-05',
        idempotency_key: randomUUID(),
        amount: '2640',
        currency: 'HNL',
        allocations: [{ invoice_id: inv, amount: '2640', exchange_rate_id: used.id }],
      },
    })
    const p = {
      organization_id: ctx.orgId,
      base: 'USD',
      quote: 'HNL',
      effective_date: '2026-09-01',
      overrides_id: used.id,
    }
    // El cobro de septiembre y la factura en HNL de noviembre (que ahora usa la tasa de septiembre).
    expect(await rpc(db, ctx.owner, 'preview_rate_impact', { p })).toEqual({ currency: 'USD', changes: 2, gains: 0 })
    await rate('USD', 'HNL', '24', '2026-09-01', { overrides_id: used.id })
    const detail = await rpc(db, finance, 'get_payment', { p_id: pay.id })
    expect(detail.allocations[0]).toMatchObject({ amount_applied: '100.00', rate: { rate: '26.4' } })
    expect((await rpc(db, finance, 'get_invoice_balance', { p_id: inv })).balance).toBe('0.00')
    expect(await rateOn('USD', 'HNL', '2026-09-05')).toMatchObject({ rate: '24' })
    await expect(rate('USD', 'HNL', '23', '2026-09-01', { overrides_id: used.id })).rejects.toThrow(/ya fue sustituida/)
  })

  it('una corrección no cambia de fecha', async () => {
    const r = await rate('USD', 'MXN', '18', '2026-10-01')
    await expect(rate('USD', 'MXN', '18', '2026-10-02', { overrides_id: r.id })).rejects.toThrow(/conserva la fecha/)
  })

  it('el aviso de una tasa nueva cuenta lo que gana conversión', async () => {
    const p = { organization_id: ctx.orgId, base: 'USD', quote: 'MXN', effective_date: '2026-02-01' }
    expect(await rpc(db, ctx.owner, 'preview_rate_impact', { p })).toMatchObject({ changes: 0, gains: 1 })
    await expect(rpc(db, team, 'preview_rate_impact', { p })).rejects.toThrow(/permiso/)
  })
})

describe('pagar un gasto en otra moneda', () => {
  it('exige tasa, conserva lo que salió de caja y salda en la moneda del gasto', async () => {
    const id = await expense('100', 'USD', '2026-06-01')
    await expect(disburse(id, { amount: '1350', currency: 'HNL' })).rejects.toThrow(/indica la tasa/)
    const rates = (await rpc(db, finance, 'get_expense_options', { p_business: ctx.businessA })).rates
    const may = rates.find((r: any) => r.effective_date === '2026-05-01')
    await disburse(id, { amount: '1350', currency: 'HNL', exchange_rate_id: may.id })
    let e = await rpc(db, finance, 'get_expense', { p_id: id })
    expect(e).toMatchObject({ paid: '50.00', pending: '50.00', state: 'partial' })
    expect(e.disbursements[0]).toMatchObject({
      amount: '1350.00',
      currency: 'HNL',
      amount_applied: '50.00',
      rate: { base: 'USD', quote: 'HNL', rate: '27' },
    })
    await expect(disburse(id, { amount: '1400', currency: 'HNL', exchange_rate_id: may.id })).rejects.toThrow(
      /Solo quedan 50.00 USD/,
    )
    // Tasa escrita a mano: queda registrada con la fecha del pago.
    await disburse(id, { amount: '1355', currency: 'HNL', rate: '27.1', rate_base: 'USD' })
    e = await rpc(db, finance, 'get_expense', { p_id: id })
    expect(e).toMatchObject({ paid: '100.00', state: 'paid' })
    expect(await rateOn('USD', 'HNL', '2026-06-10')).toMatchObject({ rate: '27.1', d: '2026-06-10' })
    // La caja suma lo que salió, en su moneda.
    const list = await rpc(db, finance, 'list_expenses', {
      p: { organization_id: ctx.orgId, business_id: ctx.businessA, from: '2026-06-01', to: '2026-06-30' },
    })
    expect(list.cash).toEqual([{ currency: 'HNL', paid: '2705.00', count: 2 }])
    expect(list.summary).toEqual([expect.objectContaining({ currency: 'USD', accrued: '100.00', paid: '100.00' })])
  })

  it('ni la escritura directa evita la regla', async () => {
    const id = await expense('10', 'USD', '2026-06-01')
    await expect(
      db.query(
        `insert into public.expense_disbursements (organization_id, business_id, expense_id, amount, currency, amount_applied, payment_date)
         values ($1, $2, $3, 10, 'HNL', 10, '2026-06-02')`,
        [ctx.orgId, ctx.businessA, id],
      ),
    ).rejects.toThrow(/lleva una tasa/)
  })
})

describe('diferencias de cambio realizadas', () => {
  it('compara cada documento a la tasa de su fecha con lo pagado a la tasa de la suya', async () => {
    const db2ctx = { from: '2026-04-01', to: '2026-04-30' }
    // Factura de 2500 HNL emitida a 25 (100.00 USD) y cobrada cuando el dólar vale 26 (96.15 USD): −3.85.
    const inv = await invoice('2500', 'HNL', '2026-02-20')
    await rpc(db, finance, 'record_payment', {
      p: {
        business_id: ctx.businessA,
        client_id: client,
        payment_date: '2026-04-10',
        idempotency_key: randomUUID(),
        amount: '2500',
        currency: 'HNL',
        allocations: [{ invoice_id: inv, amount: '2500' }],
      },
    })
    // Gasto de 2500 HNL devengado a 25 y pagado a 26: cuesta menos, +3.85.
    const exp = await expense('2500', 'HNL', '2026-02-20')
    await disburse(exp, { amount: '2500', payment_date: '2026-04-11' })
    const { differences } = await report(db2ctx)
    expect(differences).toMatchObject({ total: '0.00', count: 2, missing: 0 })
    expect(differences.items.map((d: any) => [d.kind, d.booked, d.settled, d.difference])).toEqual([
      ['expense', '100.00', '96.15', '3.85'],
      ['payment', '100.00', '96.15', '-3.85'],
    ])
    // En la moneda original no hay diferencia que informar.
    expect((await report({ ...db2ctx, currency: 'HNL' })).differences.count).toBe(0)
  })
})

describe('alcance', () => {
  it('sin analytics.read no hay reporte, y un negocio ajeno no se consulta', async () => {
    await expect(report({}, team)).rejects.toThrow(/permiso/)
    await expect(report({ business_id: ctx.businessB })).rejects.toThrow(/permiso/)
    await expect(report({ currency: 'JPY' })).rejects.toThrow(/no está activa/)
    const other = await seedOrganization(db, 'Otra', 'otro@demo.test')
    await expect(report({ business_id: null }, other.owner)).rejects.toThrow(/permiso/)
  })
})
