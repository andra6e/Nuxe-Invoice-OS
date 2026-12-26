// Fase 4: A02, A03, A04, A06, A07, A14, X10, X11, X12 y la propiedad saldo = total − asignaciones activas.
import { randomUUID } from 'node:crypto'
import { beforeAll, describe, expect, it } from 'vitest'
import { addMember, createTestDb, rpc, select, seedOrganization, type Actor, type TestDb } from './harness'

let db: TestDb
let ctx: Awaited<ReturnType<typeof seedOrganization>>
let finance: Actor
let team: Actor
let financeB: Actor
let client: string
let other: string
let clientB: string

async function newClient(name: string, businesses: string[]) {
  const c = await rpc(db, ctx.owner, 'save_client', {
    p: { organization_id: ctx.orgId, name, client_type: 'company', business_ids: businesses },
  })
  return c.id as string
}

/** Factura emitida con una sola línea por el importe indicado. */
async function invoice(total: string, extra: Record<string, unknown> = {}, business = ctx.businessA, to = client) {
  const d = await rpc(db, ctx.owner, 'save_invoice_draft', {
    p: {
      business_id: business,
      client_id: to,
      items: [{ description: 'Servicio', quantity: '1', unit_price: total }],
      ...extra,
    },
  })
  await rpc(db, ctx.owner, 'issue_invoice', {
    p: { invoice_id: d.id, version: d.version, idempotency_key: randomUUID() },
  })
  return d.id as string
}

const record = (actor: Actor, p: Record<string, unknown>, key = randomUUID()) =>
  rpc(db, actor, 'record_payment', {
    p: { business_id: ctx.businessA, client_id: client, payment_date: '2026-12-20', idempotency_key: key, ...p },
  })
const balance = (id: string) => rpc(db, finance, 'get_invoice_balance', { p_id: id })
const getPayment = (id: string, actor: Actor = finance) => rpc(db, actor, 'get_payment', { p_id: id })

beforeAll(async () => {
  db = await createTestDb()
  ctx = await seedOrganization(db)
  finance = (await addMember(db, ctx.owner, ctx.orgId, 'fin@demo.test', 'finance_manager', [ctx.businessA])).actor
  team = (await addMember(db, ctx.owner, ctx.orgId, 'equipo@demo.test', 'team_member', [ctx.businessA])).actor
  financeB = (await addMember(db, ctx.owner, ctx.orgId, 'finb@demo.test', 'finance_manager', [ctx.businessB])).actor
  client = await newClient('Cliente Pagador', [ctx.businessA, ctx.businessB])
  other = await newClient('Otro Cliente', [ctx.businessA])
  clientB = await newClient('Cliente B', [ctx.businessB])
})

describe('cobros y saldos', () => {
  it('A03: un abono de $100 sobre $300 deja saldo $200 y la factura en Parcial', async () => {
    const inv = await invoice('300')
    await record(finance, { amount: '100', allocations: [{ invoice_id: inv, amount: '100' }] })
    expect(await balance(inv)).toMatchObject({ total: '300.00', paid: '100.00', balance: '200.00', overdue: false })
    const list = await rpc(db, finance, 'list_invoices', { p: { organization_id: ctx.orgId, status: 'pending' } })
    expect(list.items.find((x: { id: string }) => x.id === inv)).toMatchObject({ paid: '100.00', balance: '200.00' })
  })

  it('A02: tres abonos que suman $300 dejan saldo 0, la factura Pagada y los tres cobros visibles', async () => {
    const inv = await invoice('300')
    for (const [amount, date] of [
      ['100', '2026-12-01'],
      ['120.50', '2026-12-10'],
      ['79.50', '2026-12-20'],
    ]) {
      await record(finance, { amount, payment_date: date, allocations: [{ invoice_id: inv, amount }] })
    }
    expect(await balance(inv)).toMatchObject({ paid: '300.00', balance: '0.00', last_payment_date: '2026-12-20' })
    const detail = await rpc(db, finance, 'get_invoice', { p_id: inv })
    expect(detail.allocations).toHaveLength(3)
    expect(detail.allocations.map((a: { payment_date: string }) => a.payment_date)).toEqual([
      '2026-12-01',
      '2026-12-10',
      '2026-12-20',
    ])
    expect(detail.can).toMatchObject({ record_payment: false, void: false })
    const paid = await rpc(db, finance, 'list_invoices', { p: { organization_id: ctx.orgId, status: 'paid' } })
    expect(paid.items.some((x: { id: string }) => x.id === inv)).toBe(true)
  })

  it('A04: una factura vencida con un abono es «Vencida · Parcial» con el saldo correcto', async () => {
    const inv = await invoice('500', { issue_date: '2025-01-01', due_date: '2025-01-31' })
    await record(finance, { amount: '125', allocations: [{ invoice_id: inv, amount: '125' }] })
    expect(await balance(inv)).toMatchObject({ paid: '125.00', balance: '375.00', overdue: true })
    const overdue = await rpc(db, finance, 'list_invoices', { p: { organization_id: ctx.orgId, status: 'overdue' } })
    expect(overdue.items.find((x: { id: string }) => x.id === inv)).toMatchObject({ balance: '375.00', overdue: true })
  })

  it('A06: un cobro cubre dos facturas con dos asignaciones y el cobro queda intacto', async () => {
    const a = await invoice('200')
    const b = await invoice('150')
    const pay = await record(finance, {
      amount: '400',
      allocations: [
        { invoice_id: a, amount: '200' },
        { invoice_id: b, amount: '150' },
      ],
    })
    expect(pay.allocations).toBe(2)
    const detail = await getPayment(pay.id)
    expect(detail).toMatchObject({ amount: '400.00', allocated: '350.00', unallocated: '50.00', status: 'confirmed' })
    expect(detail.allocations).toHaveLength(2)
    expect((await balance(a)).balance).toBe('0.00')
    expect((await balance(b)).balance).toBe('0.00')
    // Lo que sobra es crédito del cliente y aparece en Conciliación (D-017).
    const unallocated = await rpc(db, finance, 'list_payments', {
      p: { organization_id: ctx.orgId, status: 'unallocated' },
    })
    expect(unallocated.items.find((x: { id: string }) => x.id === pay.id)).toMatchObject({ unallocated: '50.00' })
  })

  it('A07: asignar más que el saldo se rechaza entero y no se aplica nada', async () => {
    const a = await invoice('100')
    const b = await invoice('100')
    const before = await db.query('select count(*)::int as n from public.payments')
    await expect(
      record(finance, {
        amount: '300',
        allocations: [
          { invoice_id: a, amount: '100' },
          { invoice_id: b, amount: '150' },
        ],
      }),
    ).rejects.toThrow(/solo le quedan 100\.00 USD/)
    expect((await db.query('select count(*)::int as n from public.payments')).rows).toEqual(before.rows)
    expect((await balance(a)).balance).toBe('100.00')

    // Tampoco más que el importe del cobro.
    await expect(
      record(finance, {
        amount: '150',
        allocations: [
          { invoice_id: a, amount: '100' },
          { invoice_id: b, amount: '60' },
        ],
      }),
    ).rejects.toThrow(/supera el importe del cobro/)
    expect((await balance(b)).balance).toBe('100.00')
  })

  it('A14: el mismo cobro enviado dos veces (doble clic) crea un solo pago', async () => {
    const inv = await invoice('80')
    const key = randomUUID()
    const p = { amount: '80', allocations: [{ invoice_id: inv, amount: '80' }] }
    const first = await record(finance, p, key)
    const second = await record(finance, p, key)
    expect(second).toEqual(first)
    const r = await db.query('select count(*)::int as n from public.payments where idempotency_key = $1', [key])
    expect(r.rows[0]).toEqual({ n: 1 })
    expect((await balance(inv)).balance).toBe('0.00')
    await expect(record(finance, { ...p, amount: '81' }, key)).rejects.toThrow(/otros datos/)
  })

  it('A14: dos envíos simultáneos con la misma clave también crean un solo pago', async () => {
    const inv = await invoice('90')
    const key = randomUUID()
    const p = { amount: '90', allocations: [{ invoice_id: inv, amount: '90' }] }
    const results = await Promise.allSettled([record(finance, p, key), record(finance, p, key)])
    expect(results.every((r) => r.status === 'fulfilled')).toBe(true)
    const r = await db.query('select count(*)::int as n from public.payments where idempotency_key = $1', [key])
    expect(r.rows[0]).toEqual({ n: 1 })
  })

  it('X10: un cobro del negocio A no se asigna a una factura del negocio B', async () => {
    const invB = await invoice('100', {}, ctx.businessB, client)
    await expect(
      record(finance, { amount: '100', allocations: [{ invoice_id: invB, amount: '100' }] }),
    ).rejects.toThrow(/no existe en este negocio/)
    // Ni saltándose la función: la FK compuesta lo impide.
    const pay = await record(finance, { amount: '100' })
    await expect(
      db.query(
        `insert into public.payment_allocations (organization_id, business_id, payment_id, invoice_id, amount_from_payment, amount_applied)
         values ($1, $2, $3, $4, 10, 10)`,
        [ctx.orgId, ctx.businessA, pay.id, invB],
      ),
    ).rejects.toThrow(/foreign key/)
  })

  it('un cobro solo se asigna a facturas emitidas del mismo cliente', async () => {
    const inv = await invoice('100', {}, ctx.businessA, other)
    await expect(record(finance, { amount: '100', allocations: [{ invoice_id: inv, amount: '100' }] })).rejects.toThrow(
      /es de otro cliente/,
    )
    const d = await rpc(db, ctx.owner, 'save_invoice_draft', {
      p: {
        business_id: ctx.businessA,
        client_id: client,
        items: [{ description: 'x', quantity: '1', unit_price: '5' }],
      },
    })
    await expect(record(finance, { amount: '5', allocations: [{ invoice_id: d.id, amount: '5' }] })).rejects.toThrow(
      /no está emitida/,
    )
    const dup = await invoice('100')
    await expect(
      record(finance, {
        amount: '100',
        allocations: [
          { invoice_id: dup, amount: '50' },
          { invoice_id: dup, amount: '50' },
        ],
      }),
    ).rejects.toThrow(/dos veces/)
  })

  it('valida importe, fecha, cliente, método y comprobante', async () => {
    await expect(record(finance, { amount: '0' })).rejects.toThrow(/mayor que cero/)
    await expect(record(finance, { amount: '10.123' })).rejects.toThrow(/2 decimales/)
    await expect(record(finance, { amount: '-5' })).rejects.toThrow(/no es un número válido/)
    await expect(record(finance, { amount: '10', payment_date: '2099-01-01' })).rejects.toThrow(/no puede ser futura/)
    await expect(record(finance, { amount: '10', client_id: clientB })).rejects.toThrow(/cliente de este negocio/)
    const methodsB = await db.query<{ id: string }>('select id from public.payment_methods where business_id = $1', [
      ctx.businessB,
    ])
    await expect(record(finance, { amount: '10', method_id: methodsB.rows[0]!.id })).rejects.toThrow(
      /no es de este negocio/,
    )
    await expect(
      record(finance, { amount: '10', receipt_path: `${ctx.businessB}/payments/${randomUUID()}.pdf` }),
    ).rejects.toThrow(/comprobante no es válido/)
    const ok = await record(finance, { amount: '10', receipt_path: `${ctx.businessA}/payments/${randomUUID()}.pdf` })
    expect((await getPayment(ok.id)).has_receipt).toBe(true)
  })
})

describe('monedas distintas (D-009)', () => {
  it('X11: asignar un cobro en HNL a una factura en USD sin tasa se rechaza', async () => {
    const inv = await invoice('100')
    await expect(
      record(finance, { amount: '2600', currency: 'HNL', allocations: [{ invoice_id: inv, amount: '2600' }] }),
    ).rejects.toThrow(/indica la tasa/)
  })

  it('con una tasa manual guarda las dos cantidades, la tasa y su origen', async () => {
    const inv = await invoice('100')
    const pay = await record(finance, {
      amount: '2600',
      currency: 'HNL',
      allocations: [{ invoice_id: inv, amount: '2600', rate: '26', rate_base: 'USD' }],
    })
    const detail = await getPayment(pay.id)
    expect(detail.allocations[0]).toMatchObject({
      amount_from_payment: '2600.00',
      amount_applied: '100.00',
      rate: { base: 'USD', quote: 'HNL', rate: '26' },
    })
    expect((await balance(inv)).balance).toBe('0.00')
    const rate = await db.query(
      "select source, effective_date::text from public.exchange_rates where note like 'Tasa usada%'",
    )
    expect(rate.rows[0]).toEqual({ source: 'manual', effective_date: '2026-12-20' })
  })

  it('con una tasa existente (en cualquier sentido) redondea a los decimales de la factura', async () => {
    const rate = await rpc(db, ctx.owner, 'set_exchange_rate', {
      p: { organization_id: ctx.orgId, base: 'USD', quote: 'HNL', rate: '26.4500', effective_date: '2026-12-15' },
    })
    const inv = await invoice('100')
    const pay = await record(finance, {
      amount: '1000',
      currency: 'HNL',
      allocations: [{ invoice_id: inv, amount: '1000', exchange_rate_id: rate.id }],
    })
    // 1000 / 26.45 = 37.807… → 37.81 USD
    expect((await getPayment(pay.id)).allocations[0]).toMatchObject({
      amount_applied: '37.81',
      rate_used: '0.0378071834',
    })
    expect((await balance(inv)).balance).toBe('62.19')
    const eur = await rpc(db, ctx.owner, 'set_exchange_rate', {
      p: { organization_id: ctx.orgId, base: 'USD', quote: 'EUR', rate: '0.9', effective_date: '2026-12-15' },
    })
    await expect(
      record(finance, {
        amount: '10',
        currency: 'HNL',
        allocations: [{ invoice_id: inv, amount: '10', exchange_rate_id: eur.id }],
      }),
    ).rejects.toThrow(/no corresponde/)
  })
})

describe('correcciones con motivo', () => {
  it('X12: anular un cobro con asignaciones las revierte y los saldos vuelven a su valor', async () => {
    const a = await invoice('100')
    const b = await invoice('60')
    const pay = await record(finance, {
      amount: '160',
      allocations: [
        { invoice_id: a, amount: '100' },
        { invoice_id: b, amount: '60' },
      ],
    })
    expect((await balance(a)).balance).toBe('0.00')
    // El Finance Manager no anula cobros (◐ en PERMISSIONS.md); el Owner sí.
    await expect(rpc(db, finance, 'void_payment', { p: { payment_id: pay.id, reason: 'Error' } })).rejects.toThrow(
      /permiso/,
    )
    await expect(rpc(db, ctx.owner, 'void_payment', { p: { payment_id: pay.id } })).rejects.toThrow(/motivo/)
    const r = await rpc(db, ctx.owner, 'void_payment', {
      p: { payment_id: pay.id, reason: 'Cobro duplicado', idempotency_key: randomUUID() },
    })
    expect(r.reversed).toBe(2)
    expect((await balance(a)).balance).toBe('100.00')
    expect((await balance(b)).balance).toBe('60.00')
    const detail = await getPayment(pay.id)
    expect(detail).toMatchObject({ status: 'void', void_reason: 'Cobro duplicado', unallocated: '0.00' })
    expect(detail.allocations.every((x: { status: string }) => x.status === 'reversed')).toBe(true)
    await expect(rpc(db, ctx.owner, 'void_payment', { p: { payment_id: pay.id, reason: 'Otra vez' } })).rejects.toThrow(
      /ya está anulado/,
    )
    await expect(
      rpc(db, finance, 'allocate_payment', {
        p: { payment_id: pay.id, allocations: [{ invoice_id: a, amount: '1' }] },
      }),
    ).rejects.toThrow(/anulado/)
    const audit = await db.query<{ action: string; reason: string | null }>(
      "select action, reason from public.audit_logs where entity_type = 'payments' and entity_id = $1 order by created_at",
      [pay.id],
    )
    expect(audit.rows.map((x) => x.action)).toEqual(['insert', 'void'])
  })

  it('◐: el Owner puede conceder a un Finance Manager el permiso de anular cobros', async () => {
    const pay = await record(finance, { amount: '15' })
    const finId = (await db.query<{ id: string }>("select id from auth.users where email = 'fin@demo.test'")).rows[0]!
      .id
    await rpc(db, ctx.owner, 'update_member_access', {
      p: {
        organization_id: ctx.orgId,
        user_id: finId,
        businesses: [{ business_id: ctx.businessA, role: 'finance_manager', extra_permissions: ['payments.void'] }],
      },
    })
    expect((await getPayment(pay.id)).can.void).toBe(true)
    await rpc(db, finance, 'void_payment', { p: { payment_id: pay.id, reason: 'Registrado por error' } })
    await rpc(db, ctx.owner, 'update_member_access', {
      p: {
        organization_id: ctx.orgId,
        user_id: finId,
        businesses: [{ business_id: ctx.businessA, role: 'finance_manager' }],
      },
    })
  })

  it('revertir una asignación devuelve el saldo y deja el importe libre para otra factura', async () => {
    const a = await invoice('100')
    const b = await invoice('100')
    const pay = await record(finance, { amount: '100', allocations: [{ invoice_id: a, amount: '100' }] })
    const allocation = (await getPayment(pay.id)).allocations[0].id
    await expect(rpc(db, finance, 'reverse_allocation', { p: { allocation_id: allocation } })).rejects.toThrow(/motivo/)
    await rpc(db, finance, 'reverse_allocation', {
      p: { allocation_id: allocation, reason: 'Era para otra factura', idempotency_key: randomUUID() },
    })
    expect((await balance(a)).balance).toBe('100.00')
    await expect(
      rpc(db, finance, 'reverse_allocation', { p: { allocation_id: allocation, reason: 'Otra vez' } }),
    ).rejects.toThrow(/ya está revertida/)
    await rpc(db, finance, 'allocate_payment', {
      p: { payment_id: pay.id, allocations: [{ invoice_id: b, amount: '100' }], idempotency_key: randomUUID() },
    })
    expect((await balance(b)).balance).toBe('0.00')
    expect((await getPayment(pay.id)).unallocated).toBe('0.00')
  })

  it('una factura con cobros aplicados no se anula hasta revertirlos', async () => {
    const inv = await invoice('100')
    const pay = await record(finance, { amount: '40', allocations: [{ invoice_id: inv, amount: '40' }] })
    expect((await rpc(db, ctx.owner, 'get_invoice', { p_id: inv })).can.void).toBe(false)
    await expect(
      rpc(db, ctx.owner, 'void_invoice', { p: { invoice_id: inv, reason: 'Error de cliente' } }),
    ).rejects.toThrow(/revierte las asignaciones/)
    await rpc(db, ctx.owner, 'void_payment', { p: { payment_id: pay.id, reason: 'Corrección' } })
    await rpc(db, ctx.owner, 'void_invoice', { p: { invoice_id: inv, reason: 'Error de cliente' } })
    expect((await balance(inv)).status).toBe('void')
  })

  it('cobros y asignaciones no se editan ni se borran, ni saltándose las funciones', async () => {
    const inv = await invoice('100')
    const pay = await record(finance, { amount: '100', allocations: [{ invoice_id: inv, amount: '100' }] })
    await expect(db.query('update public.payments set amount = 1 where id = $1', [pay.id])).rejects.toThrow(
      /no se modifica/,
    )
    await expect(db.query('delete from public.payments where id = $1', [pay.id])).rejects.toThrow(/no se elimina/)
    await expect(
      db.query('update public.payment_allocations set amount_applied = 1 where payment_id = $1', [pay.id]),
    ).rejects.toThrow(/no se modifica/)
    await expect(db.query('delete from public.payment_allocations where payment_id = $1', [pay.id])).rejects.toThrow(
      /no se elimina/,
    )
    await expect(
      db.query("update public.payments set status = 'void', voided_at = now(), void_reason = 'x' where id = $1", [
        pay.id,
      ]),
    ).rejects.toThrow(/Revierte las asignaciones/)
  })

  it('el trigger diferido impide asignar de más aunque se salten las funciones', async () => {
    const inv = await invoice('50')
    const pay = await record(finance, { amount: '100' })
    await expect(
      db.query(
        `insert into public.payment_allocations (organization_id, business_id, payment_id, invoice_id, amount_from_payment, amount_applied)
         values ($1, $2, $3, $4, 60, 60)`,
        [ctx.orgId, ctx.businessA, pay.id, inv],
      ),
    ).rejects.toThrow(/supera el total de la factura/)
  })
})

describe('permisos y aislamiento', () => {
  it('el Team Member no ve ni registra cobros', async () => {
    expect(await select(db, team, 'select id from public.payments')).toEqual([])
    expect(await select(db, team, 'select id from public.payment_allocations')).toEqual([])
    await expect(record(team, { amount: '10' })).rejects.toThrow(/permiso/)
    await expect(rpc(db, team, 'list_payments', { p: { organization_id: ctx.orgId } })).rejects.toThrow(/permiso/)
  })

  it('el Finance Manager de otro negocio no ve los cobros del negocio A', async () => {
    const pay = await record(finance, { amount: '10' })
    expect(
      await select(db, financeB, 'select id from public.payments where business_id = $1', [ctx.businessA]),
    ).toEqual([])
    await expect(getPayment(pay.id, financeB)).rejects.toThrow(/no tienes acceso/)
    const list = await rpc(db, financeB, 'list_payments', { p: { organization_id: ctx.orgId } })
    expect(list.items.every((x: { business_id: string }) => x.business_id === ctx.businessB)).toBe(true)
  })

  it('list_payments filtra por fecha de cobro y resume cada moneda por separado', async () => {
    await record(finance, { amount: '5', payment_date: '2026-11-03' })
    await record(finance, { amount: '130', currency: 'HNL', payment_date: '2026-11-04' })
    const nov = await rpc(db, finance, 'list_payments', {
      p: { organization_id: ctx.orgId, from: '2026-11-01', to: '2026-11-30' },
    })
    expect(nov.total).toBe(2)
    expect(nov.summary).toEqual([
      { currency: 'HNL', received: '130.00', unallocated: '130.00', count: 1 },
      { currency: 'USD', received: '5.00', unallocated: '5.00', count: 1 },
    ])
  })

  it('cada negocio nuevo trae sus métodos de cobro, que se pueden renombrar y desactivar', async () => {
    const options = await rpc(db, finance, 'get_payment_options', { p_business: ctx.businessA })
    expect(options.methods.map((m: { name: string }) => m.name)).toEqual([
      'Transferencia bancaria',
      'Efectivo',
      'PayPal',
      'Binance',
    ])
    await expect(
      rpc(db, finance, 'save_payment_method', { p: { business_id: ctx.businessA, name: 'Zelle' } }),
    ).rejects.toThrow(/permiso/)
    const m = await rpc(db, ctx.owner, 'save_payment_method', { p: { business_id: ctx.businessA, name: 'Zelle' } })
    await expect(
      rpc(db, ctx.owner, 'save_payment_method', { p: { business_id: ctx.businessA, name: 'zelle ' } }),
    ).rejects.toThrow(/Ya existe/)
    await rpc(db, ctx.owner, 'save_payment_method', { p: { id: m.id, active: false } })
    const after = await rpc(db, finance, 'get_payment_options', { p_business: ctx.businessA })
    expect(after.methods.some((x: { name: string }) => x.name === 'Zelle')).toBe(false)
  })
})

describe('propiedad: saldo = total − asignaciones activas', () => {
  it('se cumple tras cualquier secuencia aleatoria de cobros, repartos, reversiones y anulaciones', async () => {
    // Generador determinista (mulberry32): si falla, la semilla reproduce el caso.
    let seed = 20261226
    const rand = () => {
      seed = (seed + 0x6d2b79f5) | 0
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
    const cents = (max: number) => 1 + Math.floor(rand() * max)
    const fmt = (c: number) => (c / 100).toFixed(2)

    const prop = await newClient('Cliente Propiedad', [ctx.businessA])
    const invoices: { id: string; total: number }[] = []
    for (let i = 0; i < 6; i++) {
      const total = cents(50_000)
      invoices.push({ id: await invoice(fmt(total), {}, ctx.businessA, prop), total })
    }
    const payments: string[] = []

    for (let step = 0; step < 60; step++) {
      const op = rand()
      try {
        if (op < 0.45 || payments.length === 0) {
          const targets = invoices.filter(() => rand() < 0.4).slice(0, 3)
          const pay = await rpc(db, finance, 'record_payment', {
            p: {
              business_id: ctx.businessA,
              client_id: prop,
              amount: fmt(cents(60_000)),
              payment_date: '2026-12-01',
              idempotency_key: randomUUID(),
              allocations: targets.map((t) => ({ invoice_id: t.id, amount: fmt(cents(30_000)) })),
            },
          })
          payments.push(pay.id)
        } else if (op < 0.7) {
          const target = invoices[Math.floor(rand() * invoices.length)]!
          await rpc(db, finance, 'allocate_payment', {
            p: {
              payment_id: payments[Math.floor(rand() * payments.length)],
              allocations: [{ invoice_id: target.id, amount: fmt(cents(20_000)) }],
              idempotency_key: randomUUID(),
            },
          })
        } else if (op < 0.9) {
          const active = await db.query<{ id: string }>(
            "select id from public.payment_allocations where status = 'active' and payment_id = any($1) order by id",
            [payments],
          )
          if (active.rows.length > 0) {
            await rpc(db, finance, 'reverse_allocation', {
              p: { allocation_id: active.rows[Math.floor(rand() * active.rows.length)]!.id, reason: 'Prueba' },
            })
          }
        } else {
          await rpc(db, ctx.owner, 'void_payment', {
            p: { payment_id: payments[Math.floor(rand() * payments.length)], reason: 'Prueba' },
          })
        }
      } catch (e) {
        // Los rechazos son parte de la prueba: solo se aceptan los mensajes de negocio previstos.
        expect((e as Error).message).toMatch(/solo le quedan|supera el importe|anulado|revertida/)
      }

      for (const inv of invoices) {
        const sum = await db.query<{ applied: string; over: boolean }>(
          `select coalesce(sum(amount_applied), 0)::numeric(18,2)::text as applied,
                  coalesce(sum(amount_applied), 0) > $2::numeric as over
           from public.payment_allocations where invoice_id = $1 and status = 'active'`,
          [inv.id, fmt(inv.total)],
        )
        const b = await balance(inv.id)
        expect(sum.rows[0]!.over).toBe(false)
        expect(b.paid).toBe(sum.rows[0]!.applied)
        expect(Math.round(Number(b.balance) * 100)).toBe(inv.total - Math.round(Number(b.paid) * 100))
      }
      const over = await db.query(
        `select p.id from public.payments p
         where p.id = any($1) and (select coalesce(sum(a.amount_from_payment), 0) from public.payment_allocations a
                                   where a.payment_id = p.id and a.status = 'active') > case when p.status = 'void' then 0 else p.amount end`,
        [payments],
      )
      expect(over.rows).toEqual([])
    }
  })
})
