// Editar una factura emitida (D-104): agregar líneas sin perder número, cobros ni versiones anteriores.
import { randomUUID } from 'node:crypto'
import { beforeAll, describe, expect, it } from 'vitest'
import { addMember, createTestDb, rpc, select, seedOrganization, SERVICE, type Actor, type TestDb } from './harness'

let db: TestDb
let ctx: Awaited<ReturnType<typeof seedOrganization>>
let finance: Actor
let financeB: Actor
let client: string
let other: string

const line = (unit_price: string, description = 'Video') => ({ description, quantity: '1', unit_price })
const get = (id: string, actor: Actor = ctx.owner) => rpc(db, actor, 'get_invoice', { p_id: id })

async function issued(items: unknown[] = [line('100')], extra: Record<string, unknown> = {}) {
  const d = await rpc(db, ctx.owner, 'save_invoice_draft', {
    p: { business_id: ctx.businessA, client_id: client, items, ...extra },
  })
  await rpc(db, ctx.owner, 'issue_invoice', {
    p: { invoice_id: d.id, version: d.version, idempotency_key: randomUUID() },
  })
  return d.id as string
}
/** Lo que envía el formulario: la factura entera, con los cambios encima. */
async function save(id: string, changes: Record<string, unknown>, actor: Actor = ctx.owner) {
  const i = await get(id)
  const { version, client_id, currency, issue_date, due_date, service_period_start, service_period_end, items } = i
  const form = { version, client_id, currency, issue_date, due_date, service_period_start, service_period_end, items }
  return rpc(db, actor, 'save_invoice_draft', {
    p: { id, ...form, tax_rate_ids: i.tax_rate_ids, ...changes },
  })
}
const pay = (id: string, amount: string) =>
  rpc(db, ctx.owner, 'record_payment', {
    p: {
      business_id: ctx.businessA,
      client_id: client,
      amount,
      payment_date: '2026-03-01',
      idempotency_key: randomUUID(),
      allocations: [{ invoice_id: id, amount }],
    },
  })
const versions = async (id: string) =>
  (
    await select<{ total: string }>(
      db,
      ctx.owner,
      `select payload->>'total' as total from public.invoice_snapshots where invoice_id = $1 order by version`,
      [id],
    )
  ).map((v) => v.total)

beforeAll(async () => {
  db = await createTestDb()
  ctx = await seedOrganization(db)
  finance = (await addMember(db, ctx.owner, ctx.orgId, 'fin@demo.test', 'finance_manager', [ctx.businessA])).actor
  financeB = (await addMember(db, ctx.owner, ctx.orgId, 'finb@demo.test', 'finance_manager', [ctx.businessB])).actor
  const make = async (name: string) =>
    (
      await rpc(db, ctx.owner, 'save_client', {
        p: { organization_id: ctx.orgId, name, client_type: 'company', business_ids: [ctx.businessA] },
      })
    ).id as string
  client = await make('Cliente')
  other = await make('Otro')
})

describe('agregar videos a una emitida', () => {
  it('suma las líneas, conserva número y fecha de emisión y guarda la versión anterior', async () => {
    const id = await issued()
    const before = await get(id)
    expect(before.can.edit).toBe(true)
    expect(before.revisions).toEqual([])
    await save(id, { items: [...before.items, line('40', 'Video 2'), line('60.50', 'Video 3')] })
    const after = await get(id)
    expect(after).toMatchObject({
      status: 'issued',
      number: before.number,
      issued_at: before.issued_at,
      total: '200.50',
      balance: '200.50',
      document: { number: before.number, total: '200.50' },
      revisions: [{ before: '100.00', total: '200.50' }],
    })
    expect(after.document.items.map((x: { description: string }) => x.description)).toEqual([
      'Video',
      'Video 2',
      'Video 3',
    ])
    expect(await versions(id)).toEqual(['100.00', '200.50'])
  })

  it('una pagada queda parcial con el saldo de lo nuevo y conserva su cobro', async () => {
    const id = await issued()
    await pay(id, '100')
    expect((await get(id)).balance).toBe('0.00')
    await save(id, { items: [line('100'), line('25')] })
    const now = await get(id)
    expect(now).toMatchObject({ paid: '100.00', balance: '25.00', can: { record_payment: true } })
    expect(now.allocations).toHaveLength(1)
  })

  it('el enlace público enseña la versión nueva', async () => {
    const id = await issued()
    const { token } = await rpc(db, ctx.owner, 'create_public_link', { p: { invoice_id: id, expires_in_days: 7 } })
    await save(id, { items: [line('100'), line('25')] })
    expect(token).toBeTruthy()
    const now = await get(id)
    expect(now.links[0]).toMatchObject({ active: true })
    expect(now.document.total).toBe('125.00')
  })

  it('también cambia fechas, notas y período, y queda en la auditoría', async () => {
    const id = await issued()
    await save(id, {
      due_date: '2027-06-30',
      notes: 'Gracias',
      service_period_start: '2026-11-01',
      service_period_end: '2026-11-30',
    })
    expect((await get(id)).document).toMatchObject({
      due_date: '2027-06-30',
      notes: 'Gracias',
      service_period_start: '2026-11-01',
    })
    const log = await select<{ reason: string }>(
      db,
      ctx.owner,
      `select distinct reason from public.audit_logs where entity_id = $1 and reason like 'Edición%'`,
      [id],
    )
    expect(log).toEqual([{ reason: 'Edición de una factura emitida' }])
  })

  it('un impuesto conserva la tasa con la que se emitió', async () => {
    const t = await rpc(db, ctx.owner, 'save_tax_rate', {
      p: { business_id: ctx.businessA, name: 'Impuesto', rate: '10' },
    })
    const id = await issued([line('100')], { tax_rate_ids: [t.id] })
    await rpc(db, ctx.owner, 'save_tax_rate', { p: { id: t.id, rate: '20' } })
    await save(id, { items: [line('100'), line('100')] })
    expect(await get(id)).toMatchObject({ total: '220.00' })
  })
})

describe('límites', () => {
  it('no baja de lo pagado, ni queda en cero, sin líneas o sin fechas; nada cambia al rechazarlo', async () => {
    const id = await issued([line('100'), line('50')])
    await pay(id, '120')
    await expect(save(id, { items: [line('100')] })).rejects.toThrow(/Ya tiene 120\.00 USD pagados/)
    await expect(save(id, { items: [] })).rejects.toThrow(/al menos una línea/)
    await expect(save(id, { items: [line('0')] })).rejects.toThrow(/mayor que cero/)
    await expect(save(id, { due_date: '' })).rejects.toThrow(/fecha de emisión y de vencimiento/)
    expect(await get(id)).toMatchObject({ total: '150.00', paid: '120.00', version: 1 })
    expect(await versions(id)).toEqual(['150.00'])
    await save(id, { items: [line('120')] })
    expect(await get(id)).toMatchObject({ total: '120.00', balance: '0.00' })
  })

  it('no cambia de cliente ni de moneda', async () => {
    const id = await issued()
    await expect(save(id, { client_id: other })).rejects.toThrow(/Para cambiar el cliente/)
    await expect(save(id, { currency: 'HNL' })).rejects.toThrow(/Para cambiar la moneda/)
  })

  it('un formulario abierto no pisa un cambio posterior', async () => {
    const id = await issued()
    await save(id, { items: [line('100'), line('10')] })
    await expect(save(id, { version: 1, items: [line('5')] })).rejects.toThrow(/cambió desde que lo abriste/)
    expect((await get(id)).total).toBe('110.00')
  })

  it('una anulada no se edita', async () => {
    const id = await issued()
    await rpc(db, ctx.owner, 'void_invoice', {
      p: { invoice_id: id, reason: 'Duplicada', idempotency_key: randomUUID() },
    })
    expect((await get(id)).can.edit).toBe(false)
    await expect(save(id, { items: [line('5')] })).rejects.toThrow(/anulada no se edita/)
  })

  it('solo quien puede anularla, y nunca desde otro negocio', async () => {
    const id = await issued()
    expect((await get(id, finance)).can.edit).toBe(false)
    await expect(save(id, { items: [line('5')] }, finance)).rejects.toThrow(/permiso/)
    await expect(save(id, { items: [line('5')] }, financeB)).rejects.toThrow(/no existe o no tienes permiso/)
    expect((await get(id)).total).toBe('100.00')
  })

  it('después de editar, la protección vuelve a cerrarse', async () => {
    const id = await issued()
    await save(id, { items: [line('100'), line('10')] })
    await expect(select(db, SERVICE, 'update public.invoices set notes = $2 where id = $1', [id, 'x'])).rejects.toThrow(
      /no se puede modificar/,
    )
    await expect(select(db, SERVICE, 'delete from public.invoice_items where invoice_id = $1', [id])).rejects.toThrow(
      /no se pueden modificar/,
    )
  })
})
