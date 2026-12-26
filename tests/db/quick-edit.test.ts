// Edición rápida (D-091): estado, número, total, pagado y por cobrar, siempre con rastro y sin tocar lo ajeno.
import { randomUUID } from 'node:crypto'
import { beforeAll, describe, expect, it } from 'vitest'
import { addMember, createTestDb, rpc, select, seedOrganization, SERVICE, type Actor, type TestDb } from './harness'

let db: TestDb
let ctx: Awaited<ReturnType<typeof seedOrganization>>
let finance: Actor
let team: Actor
let financeB: Actor
let client: string

type Row = {
  id: string
  status: string
  number: string | null
  total: string
  paid: string
  balance: string
  overdue: boolean
  due_date: string
}
type Item = { description: string; unit_price: string; quantity: string }

const get = (id: string) => rpc(db, ctx.owner, 'get_invoice', { p_id: id })
const seen = async (id: string) => {
  const { status, number, total, paid } = await get(id)
  return { status, number, total, paid }
}
async function edit(
  id: string,
  field: string,
  value: string | null,
  extra: Record<string, unknown> = {},
  actor: Actor = ctx.owner,
): Promise<Row> {
  return rpc(db, actor, 'edit_invoice', {
    p: { invoice_id: id, field, value, seen: await seen(id), idempotency_key: randomUUID(), ...extra },
  })
}

const line = (unit_price: string, quantity = '1') => ({ description: 'Servicio', quantity, unit_price })
async function draft(items: unknown[] = [line('300')], extra: Record<string, unknown> = {}) {
  const d = await rpc(db, ctx.owner, 'save_invoice_draft', {
    p: { business_id: ctx.businessA, client_id: client, items, ...extra },
  })
  return d.id as string
}
async function issued(items?: unknown[], extra?: Record<string, unknown>) {
  const id = await draft(items, extra)
  await edit(id, 'status', 'pending')
  return id
}
const payments = (id: string) =>
  select<{ amount: string; status: string; payment_date: string }>(
    db,
    ctx.owner,
    `select round(y.amount, 2)::text as amount, y.status, y.payment_date::text from public.payments y
     join public.payment_allocations a on a.payment_id = y.id where a.invoice_id = $1 order by y.created_at, a.created_at`,
    [id],
  )

beforeAll(async () => {
  db = await createTestDb()
  ctx = await seedOrganization(db)
  finance = (await addMember(db, ctx.owner, ctx.orgId, 'fin@demo.test', 'finance_manager', [ctx.businessA])).actor
  team = (await addMember(db, ctx.owner, ctx.orgId, 'equipo@demo.test', 'team_member', [ctx.businessA])).actor
  financeB = (await addMember(db, ctx.owner, ctx.orgId, 'finb@demo.test', 'finance_manager', [ctx.businessB])).actor
  const c = await rpc(db, ctx.owner, 'save_client', {
    p: {
      organization_id: ctx.orgId,
      name: 'Cliente',
      client_type: 'company',
      business_ids: [ctx.businessA, ctx.businessB],
    },
  })
  client = c.id
})

describe('pagado y por cobrar', () => {
  it('una factura vencida admite un abono y queda con el saldo exacto', async () => {
    const id = await issued([line('1200')], { issue_date: '2025-01-01', due_date: '2025-01-31' })
    const r = await edit(id, 'payment', '700.50', { date: '2025-02-10' })
    expect(r).toMatchObject({ status: 'issued', paid: '700.50', balance: '499.50', overdue: true })
    expect(await payments(id)).toEqual([{ amount: '700.50', status: 'confirmed', payment_date: '2025-02-10' }])
  })

  it('subir lo pagado registra un cobro por la diferencia, con su fecha', async () => {
    const id = await issued()
    await edit(id, 'paid', '100', { date: '2026-01-05' })
    const r = await edit(id, 'paid', '250', { date: '2026-02-05' })
    expect(r).toMatchObject({ paid: '250.00', balance: '50.00' })
    expect((await payments(id)).map((x) => [x.amount, x.payment_date])).toEqual([
      ['100.00', '2026-01-05'],
      ['150.00', '2026-02-05'],
    ])
  })

  it('bajar lo pagado anula y corrige los cobros más recientes, sin borrar nada ni crear saldo a favor', async () => {
    const id = await issued()
    await edit(id, 'paid', '100', { date: '2026-01-05' })
    await edit(id, 'paid', '250', { date: '2026-02-05' })
    expect(await edit(id, 'paid', '130')).toMatchObject({ paid: '130.00', balance: '170.00' })
    const list = await payments(id)
    expect(list).toHaveLength(3)
    expect(list.filter((x) => x.status === 'void')).toEqual([
      { amount: '150.00', status: 'void', payment_date: '2026-02-05' },
    ])
    // Lo que se conserva mantiene la fecha del cobro corregido.
    expect(list.filter((x) => x.status === 'confirmed').map((x) => [x.amount, x.payment_date])).toEqual([
      ['100.00', '2026-01-05'],
      ['30.00', '2026-02-05'],
    ])
    expect(await edit(id, 'paid', '0')).toMatchObject({ paid: '0.00', balance: '300.00' })
  })

  it('un cobro repartido entre dos facturas solo cambia en la corregida', async () => {
    const [a, b] = [await issued(), await issued()]
    const pay = await rpc(db, ctx.owner, 'record_payment', {
      p: {
        business_id: ctx.businessA,
        client_id: client,
        amount: '400',
        payment_date: '2026-03-01',
        idempotency_key: randomUUID(),
        allocations: [
          { invoice_id: a, amount: '200' },
          { invoice_id: b, amount: '200' },
        ],
      },
    })
    expect(await edit(a, 'paid', '50')).toMatchObject({ paid: '50.00', balance: '250.00' })
    expect(await get(b)).toMatchObject({ paid: '200.00' })
    expect(await rpc(db, ctx.owner, 'get_payment', { p_id: pay.id })).toMatchObject({
      status: 'confirmed',
      allocated: '250.00',
      unallocated: '150.00',
    })
  })

  it('por cobrar fija el saldo: es lo mismo que cambiar lo pagado', async () => {
    const id = await issued()
    expect(await edit(id, 'balance', '120')).toMatchObject({ paid: '180.00', balance: '120.00' })
    await expect(edit(id, 'balance', '301')).rejects.toThrow(/no puede superar el total/)
  })

  it('no deja pagar más que el total ni importes sin sentido', async () => {
    const id = await issued()
    await expect(edit(id, 'paid', '300.01')).rejects.toThrow(/Supera el total/)
    await expect(edit(id, 'payment', '0')).rejects.toThrow(/mayor que cero/)
    await expect(edit(id, 'paid', '-5')).rejects.toThrow(/no es un número válido/)
    await expect(edit(id, 'paid', null)).rejects.toThrow(/Escribe un importe/)
    expect(await get(id)).toMatchObject({ paid: '0.00' })
  })

  it('el primer abono de una factura sin enviar la emite', async () => {
    const id = await draft()
    const r = await edit(id, 'payment', '100')
    expect(r).toMatchObject({ status: 'issued', paid: '100.00', balance: '200.00' })
    expect(r.number).toMatch(/^AAA-\d{3}$/)
  })
})

describe('número', () => {
  it('se reserva en una sin enviar, se respeta al emitir y la numeración sigue libre', async () => {
    const id = await draft()
    const next = (await rpc(db, ctx.owner, 'get_invoice_options', { p_business: ctx.businessA })).next_number as string
    const n = Number(String(next).replace(/\D/g, ''))
    expect(await edit(id, 'number', String(n))).toMatchObject({ status: 'draft', number: `AAA-${pad(n)}` })
    // Otra factura toma el siguiente, no el reservado.
    const other = await draft()
    expect((await edit(other, 'status', 'pending')).number).toBe(`AAA-${pad(n + 1)}`)
    expect((await edit(id, 'status', 'pending')).number).toBe(`AAA-${pad(n)}`)
  })

  it('un número más adelante no arrastra la numeración, que lo salta al llegar', async () => {
    const id = await issued()
    const n = Number((await get(id)).number.slice(4))
    expect((await edit(id, 'number', `aaa-${n + 2}`)).number).toBe(`AAA-${pad(n + 2)}`)
    const nums = []
    for (let i = 0; i < 2; i++) nums.push((await get(await issued())).number)
    expect(nums).toEqual([`AAA-${pad(n + 1)}`, `AAA-${pad(n + 3)}`])
  })

  it('no repite uno en uso ni admite otro formato', async () => {
    const [a, b] = [await issued(), await issued()]
    const taken = (await get(a)).number
    await expect(edit(b, 'number', taken)).rejects.toThrow(/ya lo tiene otra factura/)
    await expect(edit(b, 'number', 'BBB-9')).rejects.toThrow(/Escribe un número como AAA-/)
    await expect(edit(b, 'number', '')).rejects.toThrow(/lleva siempre número/)
  })
})

const pad = (n: number) => String(n).padStart(3, '0')

describe('total', () => {
  it('con una línea cambia su precio y el documento guarda una versión nueva', async () => {
    const id = await issued([line('150', '2')])
    const before = (await get(id)).snapshot_id
    expect(await edit(id, 'total', '420')).toMatchObject({ total: '420.00', balance: '420.00' })
    const after = await get(id)
    expect(after.items).toHaveLength(1)
    expect(after.items[0]).toMatchObject({ quantity: '2', unit_price: '210.00' })
    expect(after.document).toMatchObject({ total: '420.00', subtotal: '420.00' })
    expect(after.snapshot_id).not.toBe(before)
    const versions = await select<{ total: string }>(
      db,
      ctx.owner,
      `select payload->>'total' as total from public.invoice_snapshots where invoice_id = $1 order by version`,
      [id],
    )
    expect(versions.map((v) => v.total)).toEqual(['300.00', '420.00'])
  })

  it('con varias líneas la diferencia queda a la vista y las líneas no cambian', async () => {
    const id = await issued([line('100'), line('200')])
    await edit(id, 'total', '350')
    let doc = (await get(id)).document
    expect(doc.items.map((x: Item) => [x.description, x.unit_price])).toEqual([
      ['Servicio', '100.00'],
      ['Servicio', '200.00'],
      ['Ajuste', '50.00'],
    ])
    await edit(id, 'total', '280')
    doc = (await get(id)).document
    expect(doc).toMatchObject({ subtotal: '300.00', invoice_discount: '20.00', total: '280.00' })
    expect(doc.items).toHaveLength(2)
    await edit(id, 'total', '300')
    expect((await get(id)).document).toMatchObject({ invoice_discount: '0.00', total: '300.00' })
  })

  it('un precio que no reparte exacto usa el ajuste: el total es el escrito', async () => {
    const id = await issued([line('10', '3')])
    expect(await edit(id, 'total', '100')).toMatchObject({ total: '100.00' })
    const { document: doc } = await get(id)
    expect(doc.total).toBe('100.00')
    expect(doc.items.map((x: Item) => x.unit_price)).toEqual(['10.00', '70.00'])
  })

  it('no baja de lo ya pagado ni a cero', async () => {
    const id = await issued()
    await edit(id, 'paid', '200')
    await expect(edit(id, 'total', '199')).rejects.toThrow(/Ya tiene 200\.00 USD pagados/)
    await expect(edit(id, 'total', '0')).rejects.toThrow(/mayor que cero/)
    expect(await edit(id, 'total', '200')).toMatchObject({ balance: '0.00' })
  })

  it('una sin enviar sube de versión: un formulario abierto no pisa el cambio', async () => {
    const id = await draft()
    await edit(id, 'total', '310')
    await expect(
      rpc(db, ctx.owner, 'save_invoice_draft', { p: { id, version: 1, client_id: client, items: [line('1')] } }),
    ).rejects.toThrow(/cambió desde que lo abriste/)
  })
})

describe('estado', () => {
  it('de sin enviar a pagada en un paso, y de vuelta a pendiente', async () => {
    const id = await draft()
    expect(await edit(id, 'status', 'paid', { date: '2026-05-02' })).toMatchObject({ paid: '300.00', balance: '0.00' })
    expect(await payments(id)).toMatchObject([{ amount: '300.00', payment_date: '2026-05-02' }])
    expect(await edit(id, 'status', 'pending')).toMatchObject({ paid: '0.00', balance: '300.00' })
  })

  it('vuelve a sin enviar con su número, se edita y se emite otra vez con una versión nueva', async () => {
    const id = await issued()
    const { number } = await get(id)
    expect(await edit(id, 'status', 'draft')).toMatchObject({ status: 'draft', number })
    const now = await get(id)
    expect(now).toMatchObject({ snapshot_id: null, issued_at: null, can: { edit: true } })
    await rpc(db, ctx.owner, 'save_invoice_draft', {
      p: { id, version: now.version, client_id: client, items: [line('500')] },
    })
    // Ya fue una factura enviada: no se elimina.
    await expect(rpc(db, ctx.owner, 'delete_invoice_draft', { p_id: id })).rejects.toThrow(/ya se envió una vez/)
    expect(await edit(id, 'status', 'pending')).toMatchObject({ number, total: '500.00' })
    expect((await get(id)).document).toMatchObject({ number, total: '500.00' })
  })

  it('con abonos no vuelve a sin enviar ni se anula', async () => {
    const id = await issued()
    await edit(id, 'paid', '10')
    await expect(edit(id, 'status', 'draft')).rejects.toThrow(/pon primero lo pagado en 0/)
    await expect(edit(id, 'status', 'void', { reason: 'Duplicada' })).rejects.toThrow(/cobros aplicados/)
  })

  it('anular pide motivo; reactivarla la devuelve a pendiente sin revivir sus enlaces', async () => {
    const id = await issued()
    await rpc(db, ctx.owner, 'create_public_link', { p: { invoice_id: id, expires_in_days: 7 } })
    await expect(edit(id, 'status', 'void')).rejects.toThrow(/motivo/)
    expect(await edit(id, 'status', 'void', { reason: 'Duplicada' })).toMatchObject({ status: 'void', balance: '0.00' })
    await expect(edit(id, 'total', '5')).rejects.toThrow(/anulada/)
    expect(await edit(id, 'status', 'pending')).toMatchObject({ status: 'issued', balance: '300.00' })
    expect((await get(id)).links[0]).toMatchObject({ active: false })
    await expect(edit(await draft(), 'status', 'void', { reason: 'xxx' })).rejects.toThrow(/elimínala/)
  })
})

describe('seguridad', () => {
  it('avisa si la factura cambió mientras se miraba y no repite un envío duplicado', async () => {
    const id = await issued()
    const old = await seen(id)
    const key = randomUUID()
    const p = { invoice_id: id, field: 'payment', value: '100', seen: old, idempotency_key: key }
    const first = await rpc(db, ctx.owner, 'edit_invoice', { p })
    expect(await rpc(db, ctx.owner, 'edit_invoice', { p })).toEqual(first)
    expect(await payments(id)).toHaveLength(1)
    await expect(rpc(db, ctx.owner, 'edit_invoice', { p: { ...p, idempotency_key: randomUUID() } })).rejects.toThrow(
      /cambió mientras la mirabas/,
    )
  })

  it('finanzas registra abonos, pero corregir una emitida es del Owner', async () => {
    const id = await issued()
    expect(await edit(id, 'payment', '50', {}, finance)).toMatchObject({ paid: '50.00' })
    for (const [field, value] of [
      ['number', '900'],
      ['total', '500'],
      ['paid', '0'],
      ['status', 'draft'],
    ] as const)
      await expect(edit(id, field, value, {}, finance), field).rejects.toThrow(/permiso/)
  })

  it('ni el equipo ni otro negocio pueden cambiar nada', async () => {
    const id = await issued()
    for (const actor of [team, financeB])
      await expect(edit(id, 'payment', '10', {}, actor)).rejects.toThrow(/no tienes acceso/)
  })

  it('fuera de la edición rápida, lo emitido sigue sin poder tocarse', async () => {
    const id = await issued()
    await edit(id, 'total', '310')
    await expect(select(db, SERVICE, 'update public.invoices set total = 1 where id = $1', [id])).rejects.toThrow(
      /no se puede modificar/,
    )
    await expect(
      select(db, SERVICE, 'update public.invoice_items set unit_price = 1 where invoice_id = $1', [id]),
    ).rejects.toThrow(/no se pueden modificar/)
  })

  it('cada cambio queda en la auditoría', async () => {
    const id = await issued()
    await edit(id, 'total', '320')
    const log = await select<{ reason: string; old: string; new: string }>(
      db,
      ctx.owner,
      `select reason, old_values->>'total' as old, new_values->>'total' as new from public.audit_logs
       where entity_id = $1 and (old_values->>'total')::numeric <> (new_values->>'total')::numeric`,
      [id],
    )
    expect(log).toMatchObject([{ reason: 'Corrección directa' }])
    expect([Number(log[0]!.old), Number(log[0]!.new)]).toEqual([300, 320])
  })
})

it('el plazo por defecto es de 30 días', async () => {
  const id = await issued([line('10')], { issue_date: '2026-12-01' })
  expect((await get(id)).due_date).toBe('2026-12-31')
})
