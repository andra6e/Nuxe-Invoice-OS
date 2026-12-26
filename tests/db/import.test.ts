// Fase 10: X20 (totales y saldos importados = origen, informe de omitidos y fallidos), D-067, D-068 y D-069.
import { randomUUID } from 'node:crypto'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  addMember,
  ANON,
  createTestDb,
  createUser,
  rpc,
  seedOrganization,
  select,
  user,
  type Actor,
  type TestDb,
} from './harness'

let db: TestDb
let ctx: Awaited<ReturnType<typeof seedOrganization>>
let finance: Actor
let team: Actor

type Rows = Partial<Record<'client' | 'invoice' | 'line' | 'payment' | 'expense', Record<string, unknown>[]>>
const numbered = (rows: Rows) =>
  Object.fromEntries(
    Object.entries(rows).map(([k, v]) => [k, v!.map((r, i) => ({ n: i + 2, raw: { fila: String(i) }, ...r }))]),
  )
const run = (rows: Rows, extra: Record<string, unknown> = {}, actor: Actor = ctx.owner) =>
  rpc(db, actor, 'run_import', {
    p: {
      business_id: ctx.businessA,
      source: 'csv',
      label: 'Prueba',
      dry_run: false,
      idempotency_key: randomUUID(),
      rows: numbered(rows),
      ...extra,
    },
  })
const revert = (id: string, reason = 'Se eligió el archivo equivocado', actor: Actor = ctx.owner) =>
  rpc(db, actor, 'revert_import', { p: { id, reason, idempotency_key: randomUUID() } })
const one = async <T = any>(sql: string, params: unknown[] = []) => (await db.query<T>(sql, params)).rows[0]!
const count = async (table: string) => Number((await one<{ n: string }>(`select count(*) as n from public.${table}`)).n)
const byNumber = (number: string, business = ctx.businessA) =>
  one<{ id: string; status: string; total: string; due_date: string | null }>(
    `select id, status, total::text, due_date::text from public.invoices where business_id = $1 and invoice_number = $2 and import_reverted_at is null`,
    [business, number],
  )
const issue = (r: any, ref: string) => r.issues.find((x: any) => x.ref === ref)
const inv = (number: string, client: string, total: string, extra: Record<string, unknown> = {}) => ({
  external_id: number,
  number,
  client,
  status: 'issued',
  issue_date: '2026-05-02',
  period_start: '2026-04-01',
  period_end: '2026-04-30',
  currency: 'USD',
  total,
  ...extra,
})
const DRIVE = 'https://drive.google.com/drive/folders/1AbC_dE-f?usp=sharing&x=%20y'

const HISTORY: Rows = {
  client: [
    { external_id: 'c1', name: 'Agencia Uno', client_type: 'agency' },
    { external_id: 'c2', name: 'Cliente Final', client_type: 'company' },
    { external_id: 'c3', name: 'Directo', client_type: 'person' },
  ],
  invoice: [
    inv('AAA-010', 'Agencia Uno', '300.00', { balance: '100.00', original_name: 'Factura#10' }),
    inv('AAA-011', 'Directo', '80.00', { balance: '0.00', due_date: '2026-05-31' }),
    inv('AAA-012', 'Directo', '50.00', { status: 'draft', original_name: 'Factura#12' }),
    inv('AAA-013', 'Directo', '99.00'),
    inv('AAA-014', 'Nadie', '10.00'),
  ],
  line: [
    {
      invoice: 'AAA-010',
      description: 'Reel 1',
      quantity: '2',
      unit_price: '100.00',
      end_client: 'Cliente Final',
      drive_url: DRIVE,
    },
    { invoice: 'AAA-010', description: 'Reel 2', quantity: '1', unit_price: '100.00' },
    { invoice: 'AAA-013', description: 'Reel', quantity: '1', unit_price: '98.00' },
    { invoice: 'AAA-900', description: 'Huérfana', quantity: '1', unit_price: '5.00' },
  ],
  payment: [
    { external_id: 'p1', invoice: 'AAA-010', amount: '200.00', date: '2026-05-20', method: 'Zelle raro' },
    { external_id: 'p2', invoice: 'AAA-011', amount: '80.00' },
    { external_id: 'p3', invoice: 'AAA-012', amount: '10.00', date: '2026-05-20' },
    { external_id: 'p4', invoice: 'AAA-010', amount: '100.01', date: '2026-05-21' },
    { external_id: 'p5', invoice: 'AAA-010', amount: '10.00', currency: 'HNL', date: '2026-05-21' },
    { external_id: 'p6', invoice: 'AAA-010', amount: '10.00', date: '2099-01-01' },
  ],
  expense: [
    {
      external_id: 'g1',
      description: 'Suscripción',
      category: 'Software y suscripciones',
      amount: '12.00',
      currency: 'USD',
      date: '2026-05-03',
      paid_date: '2026-05-03',
    },
    {
      external_id: 'g2',
      description: 'Cable',
      category: 'Equipo',
      amount: '132.00',
      currency: 'HNL',
      date: '2026-05-04',
    },
    {
      external_id: 'g3',
      description: 'Futuro',
      category: 'Equipo',
      amount: '1.00',
      currency: 'USD',
      date: '2099-05-04',
    },
    {
      external_id: 'g4',
      description: 'Sin categoría',
      category: 'Inventada',
      amount: '1.00',
      currency: 'USD',
      date: '2026-05-04',
    },
  ],
}

beforeAll(async () => {
  db = await createTestDb()
  ctx = await seedOrganization(db)
  finance = (await addMember(db, ctx.owner, ctx.orgId, 'fin@demo.test', 'finance_manager', [ctx.businessA])).actor
  team = (await addMember(db, ctx.owner, ctx.orgId, 'equipo@demo.test', 'team_member', [ctx.businessA])).actor
})

describe('vista previa', () => {
  it('enseña el resultado real y no deja nada en la base', async () => {
    const tables = [
      'clients',
      'business_clients',
      'agency_clients',
      'invoices',
      'invoice_items',
      'invoice_snapshots',
      'payments',
      'payment_allocations',
      'expenses',
      'import_batches',
      'import_rows',
      'audit_logs',
    ]
    const before = await Promise.all(tables.map(count))
    const preview = await run(HISTORY, { dry_run: true })
    expect(await Promise.all(tables.map(count))).toEqual(before)
    expect(preview.id).toBeNull()
    expect(preview.counts.invoice).toEqual({ imported: 3, failed: 2 })
    expect(preview.next_number).toBe(15)
    expect(await one(`select count(*)::int as n from public.invoice_sequences where next_number > 1`)).toEqual({ n: 0 })
  })

  it('sin decir nada, es una vista previa', async () => {
    const r = await rpc(db, ctx.owner, 'run_import', {
      p: { business_id: ctx.businessA, source: 'csv', rows: { client: [{ name: 'X' }] } },
    })
    expect(r.id).toBeNull()
    expect(await count('clients')).toBe(0)
  })
})

describe('importación', () => {
  let batch: any

  it('X20: importa lo que cuadra y explica cada fila que no', async () => {
    batch = await run(HISTORY)
    expect(batch.counts).toEqual({
      client: { imported: 3 },
      invoice: { imported: 3, failed: 2 },
      line: { imported: 2, failed: 2 },
      payment: { imported: 2, failed: 4 },
      expense: { imported: 2, failed: 2 },
    })
    expect(issue(batch, 'AAA-013').message).toBe('Las líneas suman 98.00 y el total del origen es 99.00')
    expect(issue(batch, 'AAA-014').message).toContain('«Nadie» no está')
    const failed = batch.issues.filter((x: any) => x.outcome === 'failed').map((x: any) => x.message)
    expect(failed).toEqual(
      expect.arrayContaining([
        'La factura AAA-900 no está en el archivo de facturas',
        'La factura AAA-012 no está emitida: no admite cobros',
        'El cobro de 100.01 supera lo que queda por cobrar de AAA-010 (100.00)',
        'El cobro está en HNL y la factura en USD: regístralo a mano con su tasa',
        'La fecha del cobro está en el futuro',
        'Es un gasto futuro: todavía no ha ocurrido',
        'La categoría «Inventada» no existe en este negocio',
      ]),
    )
  })

  it('X20: totales, cobrado y saldo por cliente y por mes iguales al origen; lo que falló sale como diferencia', async () => {
    const r = batch.reconciliation
    expect(r.clients.find((c: any) => c.client === 'Agencia Uno')).toMatchObject({
      total: '300.00',
      system_total: '300.00',
      system_paid: '200.00',
      balance: '100.00',
      system_balance: '100.00',
    })
    expect(r.months).toEqual([
      {
        month: '2026-04',
        currency: 'USD',
        invoices: 4,
        system_invoices: 2,
        total: '489.00',
        system_total: '380.00',
        balance: '209.00',
        system_balance: '100.00',
      },
    ])
    expect(r.differences.map((d: any) => d.number)).toEqual(['AAA-013', 'AAA-014'])
    expect(r.expenses).toEqual([
      { currency: 'HNL', count: 1, system_count: 1, total: '132.00', system_total: '132.00' },
      { currency: 'USD', count: 3, system_count: 1, total: '14.00', system_total: '12.00' },
    ])
  })

  it('conserva número, enlace de Drive exacto, cliente final, nombre original y método', async () => {
    const i = await byNumber('AAA-010')
    const full = await rpc(db, ctx.owner, 'get_invoice', { p_id: i.id })
    expect(full.items[0].drive_url).toBe(DRIVE)
    expect(full.internal_notes).toContain('Nombre en el origen: Factura#10')
    expect(
      await one(
        `select c.name from public.invoice_items t join public.clients c on c.id = t.end_client_id where t.invoice_id = $1`,
        [i.id],
      ),
    ).toEqual({ name: 'Cliente Final' })
    expect(await one(`select notes from public.payments where amount = 200`)).toEqual({
      notes: 'Método en el origen: Zelle raro',
    })
    expect(
      await one(`select original from public.import_rows where batch_id = $1 and kind = 'invoice' and row_number = 2`, [
        batch.id,
      ]),
    ).toEqual({ original: { fila: '0' } })
  })

  it('sin vencimiento en el origen no hay mora, y la fecha no se inventa', async () => {
    const i = await byNumber('AAA-010')
    expect(i).toMatchObject({ status: 'issued', due_date: null })
    expect(await rpc(db, ctx.owner, 'get_invoice_balance', { p_id: i.id })).toMatchObject({
      balance: '100.00',
      overdue: false,
    })
    const list = await rpc(db, ctx.owner, 'list_invoices', { p: { organization_id: ctx.orgId } })
    expect(list.items.find((x: any) => x.number === 'AAA-010')).toMatchObject({ due_date: null })
    await expect(
      db.query(`update public.invoices set due_date = null where invoice_number = 'AAA-011'`),
    ).rejects.toThrow()
  })

  it('un cobro sin fecha salda la factura, sale en la lista y queda fuera del flujo de caja', async () => {
    const i = await byNumber('AAA-011')
    expect(await rpc(db, ctx.owner, 'get_invoice_balance', { p_id: i.id })).toMatchObject({ balance: '0.00' })
    const a = await rpc(db, ctx.owner, 'get_analytics', {
      p: { organization_id: ctx.orgId, basis: 'cash', from: '2026-01-01', to: '2026-12-31' },
    })
    expect(a.undated).toEqual([{ currency: 'USD', count: 1, amount: '80.00' }])
    const cash = async (range: Record<string, string>) =>
      (
        await rpc(db, ctx.owner, 'get_analytics', {
          p: { organization_id: ctx.orgId, basis: 'cash', sections: ['metrics'], ...range },
        })
      ).metrics.caja
    expect(await cash({ from: '2026-01-01', to: '2026-12-31' })).toMatchObject({ income: '200.00' })
    expect(await cash({})).toMatchObject({ income: '200.00' })
    const pays = await rpc(db, ctx.owner, 'list_payments', { p: { organization_id: ctx.orgId } })
    expect(pays.items.at(-1)).toMatchObject({ payment_date: null, amount: '80.00' })
  })

  it('un cobro registrado aquí sigue necesitando fecha', async () => {
    const i = await byNumber('AAA-010')
    await expect(
      rpc(db, ctx.owner, 'record_payment', {
        p: {
          business_id: ctx.businessA,
          client_id: (await one(`select client_id from public.invoices where id = $1`, [i.id])).client_id,
          amount: '1',
          allocations: [{ invoice_id: i.id, amount: '1' }],
          idempotency_key: randomUUID(),
        },
      }),
    ).rejects.toThrow()
    await expect(
      db.query(
        `insert into public.payments (organization_id, business_id, client_id, amount, currency) select organization_id, business_id, client_id, 1, 'USD' from public.invoices where id = $1`,
        [i.id],
      ),
    ).rejects.toThrow(/payments_date_known/)
  })

  it('la numeración sigue después del mayor número del origen, borradores incluidos', async () => {
    expect(batch.next_number).toBe(15)
    const draft = await one(`select invoice_number, internal_notes from public.invoices where status = 'draft'`)
    expect(draft.invoice_number).toBeNull()
    expect(draft.internal_notes).toContain('Número del borrador en el origen: AAA-012')
  })

  it('repetirla no duplica: solo entra lo nuevo, y corregir una fila que falló la añade', async () => {
    const before = await count('payments')
    const again = await run(HISTORY)
    expect(again.counts.invoice).toEqual({ skipped: 3, failed: 2 })
    expect(again.counts.payment).toEqual({ skipped: 2, failed: 4 })
    expect(again.counts.expense).toEqual({ skipped: 2, failed: 2 })
    expect(await count('payments')).toBe(before)
    const fixed = await run({
      invoice: [inv('AAA-013', 'Directo', '98.00')],
      line: [{ invoice: 'AAA-013', description: 'Reel', quantity: '1', unit_price: '98.00' }],
      payment: [{ external_id: 'p7', invoice: 'AAA-010', amount: '50.00', date: '2026-06-01' }],
    })
    expect(fixed.counts).toMatchObject({ invoice: { imported: 1 }, payment: { imported: 1 } })
    expect(await rpc(db, ctx.owner, 'get_invoice_balance', { p_id: (await byNumber('AAA-010')).id })).toMatchObject({
      balance: '50.00',
    })
  })

  it('el mismo envío dos veces es una sola importación', async () => {
    const key = randomUUID()
    const rows = { client: [{ external_id: 'c9', name: 'Doble Clic' }] }
    const [a, b] = [await run(rows, { idempotency_key: key }), await run(rows, { idempotency_key: key })]
    expect(b.id).toBe(a.id)
    await expect(run({ client: [{ name: 'Otro' }] }, { idempotency_key: key })).rejects.toThrow()
  })

  it('no cambia un cliente que ya existía', async () => {
    const r = await run({
      client: [{ external_id: 'zz', name: ' directo ', email: 'otro@x.test', client_type: 'agency' }],
    })
    expect(r.counts.client).toEqual({ skipped: 1 })
    expect(await one(`select client_type, email from public.clients where name = 'Directo'`)).toEqual({
      client_type: 'person',
      email: null,
    })
  })

  it('un número que ya usa una factura propia no se pisa', async () => {
    const r = await run({ invoice: [inv('AAA-10', 'Directo', '5.00')] }, { source: 'notion' })
    expect(r.issues[0]).toMatchObject({ outcome: 'failed', message: 'El número AAA-10 ya existe en este negocio' })
  })

  it('rechaza otra serie, enlaces que no son https, repetidos y cliente final sin agencia', async () => {
    const r = await run({
      invoice: [
        inv('BBB-001', 'Directo', '5.00'),
        inv('AAA-020', 'Directo', '5.00'),
        inv('AAA-021', 'Directo', '5.00'),
        inv('AAA-022', 'Directo', '5.00'),
        inv('AAA-022', 'Directo', '5.00'),
      ],
      line: [
        { invoice: 'AAA-020', description: 'x', unit_price: '5.00', drive_url: 'javascript:alert(1)' },
        { invoice: 'AAA-021', description: 'x', unit_price: '5.00', end_client: 'Cliente Final' },
      ],
    })
    const msgs = r.issues.filter((x: any) => x.outcome === 'failed').map((x: any) => x.message)
    expect(msgs).toEqual([
      'El número BBB-001 no sigue la serie AAA- de este negocio',
      'Línea 1: el enlace no es una dirección https válida',
      'Línea 1: hay cliente final, pero «Directo» no está marcado como agencia',
      'Repetida en el archivo: «AAA-022» ya apareció antes',
    ])
    expect(r.counts.invoice).toEqual({ imported: 1, failed: 4 })
    await revert(r.id)
  })
})

describe('deshacer', () => {
  const rows: Rows = {
    client: [{ external_id: 'd1', name: 'Para Deshacer' }],
    invoice: [inv('AAA-100', 'Para Deshacer', '40.00'), inv('AAA-101', 'Para Deshacer', '7.00', { status: 'draft' })],
    payment: [{ external_id: 'dp1', invoice: 'AAA-100', amount: '15.00', date: '2026-05-20' }],
    expense: [
      {
        external_id: 'dg1',
        description: 'Gasto a deshacer',
        category: 'Equipo',
        amount: '3.00',
        currency: 'USD',
        date: '2026-05-04',
        paid_date: '2026-05-04',
      },
    ],
  }

  it('D-069: anula sin borrar, libera el número y permite volver a importar', async () => {
    const seq = async () =>
      (await one(`select next_number from public.invoice_sequences where business_id = $1`, [ctx.businessA]))
        .next_number
    const before = await seq()
    const b = await run(rows)
    expect(await seq()).toBe(102)
    await revert(b.id)
    expect(await seq()).toBe(before)
    expect(
      await one(
        `select status, void_reason, import_reverted_at is not null as reverted from public.invoices where invoice_number = 'AAA-100'`,
      ),
    ).toEqual({
      status: 'void',
      void_reason: 'Importación deshecha: Se eligió el archivo equivocado',
      reverted: true,
    })
    expect(await one(`select status from public.payments where import_batch_id = $1`, [b.id])).toEqual({
      status: 'void',
    })
    expect(await one(`select status from public.expenses where import_batch_id = $1`, [b.id])).toEqual({
      status: 'void',
    })
    expect(await one(`select status from public.clients where name = 'Para Deshacer'`)).toEqual({ status: 'archived' })
    expect(
      await one(`select count(*)::int as n from public.audit_logs where reason like 'Importación deshecha:%'`),
    ).not.toEqual({ n: 0 })
    const list = await rpc(db, ctx.owner, 'list_invoices', { p: { organization_id: ctx.orgId, status: 'void' } })
    expect(list.items.filter((x: any) => x.number === 'AAA-100')).toEqual([])

    const again = await run(rows)
    expect(again.counts).toMatchObject({
      client: { imported: 1 },
      invoice: { imported: 2 },
      payment: { imported: 1 },
      expense: { imported: 1 },
    })
    expect(await one(`select status from public.clients where name = 'Para Deshacer'`)).toEqual({ status: 'active' })
    await expect(revert(b.id)).rejects.toThrow('ya se deshizo')
  })

  it('se niega si después se trabajó sobre lo importado', async () => {
    const i = await byNumber('AAA-100')
    const { client_id, import_batch_id } = await one(
      `select client_id, import_batch_id from public.invoices where id = $1`,
      [i.id],
    )
    await rpc(db, ctx.owner, 'record_payment', {
      p: {
        business_id: ctx.businessA,
        client_id,
        amount: '5',
        payment_date: '2026-12-01',
        allocations: [{ invoice_id: i.id, amount: '5' }],
        idempotency_key: randomUUID(),
      },
    })
    await expect(revert(import_batch_id)).rejects.toThrow('AAA-100 tiene cobros que no son de esta importación')
    expect(await rpc(db, ctx.owner, 'get_invoice_balance', { p_id: i.id })).toMatchObject({ balance: '20.00' })
  })

  it('pide un motivo', async () => {
    const b = await run({ client: [{ external_id: 'm1', name: 'Sin Motivo' }] })
    await expect(revert(b.id, ' ')).rejects.toThrow('Escribe el motivo')
  })
})

describe('permisos', () => {
  it('solo quien tiene import.run importa, lee o deshace', async () => {
    const b = await run({ client: [{ external_id: 'q1', name: 'Privado' }] })
    const stranger = user(await createUser(db, 'nadie@demo.test'))
    for (const actor of [finance, team, stranger, ANON]) {
      await expect(run({ client: [{ name: 'X' }] }, {}, actor)).rejects.toThrow()
      await expect(rpc(db, actor, 'get_import', { p_id: b.id })).rejects.toThrow()
      await expect(rpc(db, actor, 'list_imports', { p_org: ctx.orgId })).rejects.toThrow()
      await expect(revert(b.id, 'porque sí', actor)).rejects.toThrow()
    }
    for (const actor of [finance, team, stranger]) {
      expect(await select(db, actor, 'select id from public.import_batches')).toEqual([])
      expect(await select(db, actor, 'select id from public.import_rows')).toEqual([])
    }
    await expect(
      select(db, ctx.owner, `update public.import_rows set outcome = 'failed' returning id`),
    ).rejects.toThrow(/permission denied/)
    expect((await rpc(db, ctx.owner, 'list_imports', { p_org: ctx.orgId })).length).toBeGreaterThan(0)
  })

  it('otra organización no ve ni toca nada, y los dos negocios no se mezclan', async () => {
    const other = await seedOrganization(db, 'Otra', 'otra@demo.test')
    const mine = (await rpc(db, ctx.owner, 'list_imports', { p_org: ctx.orgId }))[0]
    await expect(rpc(db, other.owner, 'get_import', { p_id: mine.id })).rejects.toThrow('no existe o no tienes acceso')
    await expect(revert(mine.id, 'ajena', other.owner)).rejects.toThrow('no existe o no tienes acceso')
    const r = await run(
      {
        invoice: [inv('BBB-010', 'Directo', '5.00')],
        payment: [{ external_id: 'p1', invoice: 'AAA-010', amount: '1.00' }],
      },
      { business_id: ctx.businessB },
    )
    expect(r.issues.map((x: any) => x.message)).toEqual([
      'El cliente «Directo» no está en este negocio ni en el archivo de clientes',
      'La factura AAA-010 no se importó',
    ])
  })
})

describe('tamaño', () => {
  it('una carga de 1000 filas cuadra entera y una más no se admite', async () => {
    const n = 333
    const big: Rows = {
      client: [{ external_id: 'big', name: 'Volumen' }],
      invoice: Array.from({ length: n }, (_, i) => inv(`BBB-${1000 + i}`, 'Volumen', '10.00')),
      line: Array.from({ length: n }, (_, i) => ({
        invoice: `BBB-${1000 + i}`,
        description: 'x',
        unit_price: '10.00',
      })),
      payment: Array.from({ length: n }, (_, i) => ({
        external_id: `b${i}`,
        invoice: `BBB-${1000 + i}`,
        amount: '4.00',
      })),
    }
    const r = await run(big, { business_id: ctx.businessB, dry_run: true })
    expect(r.reconciliation.differences).toEqual([])
    expect(r.reconciliation.totals[0]).toMatchObject({ system_total: '3330.00', system_balance: '1998.00' })
    await expect(
      run({ client: Array.from({ length: 1001 }, (_, i) => ({ name: `c${i}` })) }, { dry_run: true }),
    ).rejects.toThrow('hasta 1000')
  }, 120_000)
})
